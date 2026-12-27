import { describe, expect, it } from "vitest";
import {
  appendSceneShortcut,
  sceneShortcuts,
} from "@/lib/scene-shortcuts";

describe("scene shortcuts", () => {
  it("adds a camera detail without replacing the current prompt", () => {
    expect(
      appendSceneShortcut("Crie uma cena de personagem.", "camera-top"),
    ).toContain("Câmera de cima");
  });

  it("starts with the shortcut when the prompt is empty", () => {
    expect(appendSceneShortcut("", "night")).toContain("Cena de noite");
  });

  it("provides camera, time, and atmosphere options", () => {
    expect(sceneShortcuts.some((item) => item.group === "Câmera")).toBe(true);
    expect(
      sceneShortcuts.some((item) => item.group === "Hora e iluminação"),
    ).toBe(true);
    expect(sceneShortcuts.some((item) => item.group === "Atmosfera")).toBe(
      true,
    );
  });
});
