import { notFound } from "next/navigation";
import { RecordManager } from "@/components/modules/record-manager";
import { moduleConfigs } from "@/lib/modules";

export default async function ModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module } = await params;
  const config = moduleConfigs[module];

  if (!config) notFound();

  return <RecordManager config={config} />;
}
