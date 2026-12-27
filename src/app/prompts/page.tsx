import { OfficialPromptLibrary } from "@/components/prompt-library/OfficialPromptLibrary";
import { RecordManager } from "@/components/modules/record-manager";
import { moduleConfigs } from "@/lib/modules";

export default function PromptsPage() {
  return (
    <div className="mx-auto max-w-[1500px]">
      <OfficialPromptLibrary />
      <div className="mt-10 border-t border-white/8 pt-10">
        <RecordManager config={moduleConfigs.prompts} />
      </div>
    </div>
  );
}
