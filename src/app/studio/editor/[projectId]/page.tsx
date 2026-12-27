import { notFound, redirect } from "next/navigation";
import { EditorShell } from "@/components/video-studio/EditorShell";
import { createClient } from "@/lib/supabase/server";
import type {
  EditorProject,
  ProjectAsset,
} from "@/lib/video-studio/editor-types";
import {
  createDefaultTimelineState,
  restoreTimelineState,
} from "@/lib/video-studio/project-serializer";

type EditorProjectRow = {
  id: string;
  project_id: string;
  owner_id: string;
  name: string;
  aspect_ratio: EditorProject["aspectRatio"];
  width: number;
  height: number;
  fps: number;
  duration_seconds: number;
  timeline_data: unknown;
  created_at: string;
  updated_at: string;
};

type EditorAssetRow = {
  id: string;
  asset_id: string;
  metadata: Record<string, unknown>;
};

function EditorUnavailable() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#0B0D10] px-4 text-[#F3F4F6]">
      <div className="max-w-lg rounded-2xl border border-yellow-400/20 bg-[#181C23] p-6 text-center">
        <h1 className="text-lg font-semibold">Estrutura do editor pendente</h1>
        <p className="mt-3 text-sm leading-6 text-[#A1A8B3]">
          A migração do FERANIX VIDEO STUDIO ainda não foi aplicada ao Supabase.
          Execute o SQL preparado para revisão antes de abrir o editor.
        </p>
      </div>
    </main>
  );
}

function EditorLoadError({ message }: { message: string }) {
  return (
    <main className="grid min-h-screen place-items-center bg-[#0B0D10] px-4 text-[#F3F4F6]">
      <div className="max-w-lg rounded-2xl border border-red-400/20 bg-[#181C23] p-6 text-center">
        <h1 className="text-lg font-semibold">Não foi possível abrir o editor</h1>
        <p className="mt-3 text-sm leading-6 text-red-300">{message}</p>
      </div>
    </main>
  );
}

export default async function EditorPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const supabase = await createClient();
  if (!supabase) {
    redirect("/login");
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    redirect("/login");
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, name")
    .eq("id", projectId)
    .eq("owner_id", userData.user.id)
    .maybeSingle();

  if (projectError) {
    return <EditorLoadError message="Não foi possível validar o projeto selecionado." />;
  }
  if (!project) {
    notFound();
  }

  const editorProjectQuery = await supabase
    .from("editor_projects")
    .select("*")
    .eq("project_id", projectId)
    .eq("owner_id", userData.user.id)
    .maybeSingle();

  if (
    editorProjectQuery.error &&
    (editorProjectQuery.error.code === "PGRST205" ||
      editorProjectQuery.error.code === "42P01")
  ) {
    return <EditorUnavailable />;
  }
  if (editorProjectQuery.error) {
    return <EditorLoadError message="Não foi possível carregar o projeto do editor." />;
  }

  let editorProjectRow = editorProjectQuery.data as EditorProjectRow | null;
  if (!editorProjectRow) {
    const insertResult = await supabase
      .from("editor_projects")
      .insert({
        project_id: projectId,
        owner_id: userData.user.id,
        name: project.name,
        aspect_ratio: "16:9",
        width: 1920,
        height: 1080,
        fps: 30,
        duration_seconds: 30,
        timeline_data: createDefaultTimelineState(30),
      })
      .select("*")
      .single();
    if (insertResult.error) {
      return <EditorLoadError message="Não foi possível criar o projeto do editor." />;
    }
    editorProjectRow = insertResult.data as EditorProjectRow;
  }

  const [assetsResult, editorAssetsResult] = await Promise.all([
    supabase
      .from("assets")
      .select("id, name, category, storage_bucket, storage_path, mime_type, size_bytes, created_at")
      .eq("project_id", projectId)
      .eq("owner_id", userData.user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("editor_assets")
      .select("id, asset_id, metadata")
      .eq("editor_project_id", editorProjectRow.id),
  ]);

  if (assetsResult.error) {
    return <EditorLoadError message="Não foi possível carregar os arquivos do projeto." />;
  }
  if (
    editorAssetsResult.error &&
    (editorAssetsResult.error.code === "PGRST205" ||
      editorAssetsResult.error.code === "42P01")
  ) {
    return <EditorUnavailable />;
  }
  if (editorAssetsResult.error) {
    return <EditorLoadError message="Não foi possível carregar os metadados do editor." />;
  }

  const projectAssets = (assetsResult.data ?? []) as ProjectAsset[];
  const existingEditorAssets =
    (editorAssetsResult.data ?? []) as EditorAssetRow[];
  const existingAssetIds = new Set(
    existingEditorAssets.map((editorAsset) => editorAsset.asset_id),
  );
  const missingEditorAssets = projectAssets
    .filter((asset) => !existingAssetIds.has(asset.id))
    .map((asset) => ({
      editor_project_id: editorProjectRow!.id,
      asset_id: asset.id,
      owner_id: userData.user.id,
      metadata: {},
    }));

  if (missingEditorAssets.length) {
    const insertEditorAssets = await supabase
      .from("editor_assets")
      .insert(missingEditorAssets);
    if (insertEditorAssets.error) {
      return <EditorLoadError message="Não foi possível preparar os metadados dos arquivos." />;
    }
  }

  const editorAssetsAfterInsert = missingEditorAssets.length
    ? await supabase
        .from("editor_assets")
        .select("id, asset_id, metadata")
        .eq("editor_project_id", editorProjectRow.id)
    : editorAssetsResult;
  if (editorAssetsAfterInsert.error) {
    return <EditorLoadError message="Não foi possível carregar os metadados dos arquivos." />;
  }

  const editorAssets = (editorAssetsAfterInsert.data ?? []) as EditorAssetRow[];
  const metadataMap = new Map(
    editorAssets.map((editorAsset) => [
      editorAsset.asset_id,
      {
        editor_asset_id: editorAsset.id,
        metadata: editorAsset.metadata,
      },
    ]),
  );
  const assets = projectAssets.map((asset) => ({
    ...asset,
    ...metadataMap.get(asset.id),
  })) as ProjectAsset[];

  const editorProject: EditorProject = {
    id: editorProjectRow.id,
    projectId: editorProjectRow.project_id,
    ownerId: editorProjectRow.owner_id,
    name: editorProjectRow.name,
    aspectRatio: editorProjectRow.aspect_ratio,
    width: editorProjectRow.width,
    height: editorProjectRow.height,
    fps: editorProjectRow.fps,
    durationSeconds: editorProjectRow.duration_seconds,
    timelineData: restoreTimelineState(
      editorProjectRow.timeline_data,
      editorProjectRow.fps,
    ),
    createdAt: editorProjectRow.created_at,
    updatedAt: editorProjectRow.updated_at,
  };

  return (
    <EditorShell
      projectId={projectId}
      editorProjectId={editorProjectRow.id}
      projectName={project.name}
      editorProject={editorProject}
      assets={assets}
    />
  );
}
