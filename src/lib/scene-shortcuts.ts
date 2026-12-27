export type SceneShortcutGroup = "Câmera" | "Hora e iluminação" | "Atmosfera";

export type SceneShortcut = {
  id: string;
  label: string;
  group: SceneShortcutGroup;
  text: string;
};

export const sceneShortcuts: SceneShortcut[] = [
  {
    id: "camera-top",
    label: "Câmera de cima",
    group: "Câmera",
    text: "Câmera de cima, vista top-down, mostrando a composição completa do cenário.",
  },
  {
    id: "camera-front",
    label: "Câmera frontal",
    group: "Câmera",
    text: "Câmera frontal, sujeito olhando diretamente para a lente, enquadramento estável.",
  },
  {
    id: "camera-side",
    label: "Câmera lateral",
    group: "Câmera",
    text: "Câmera lateral, perfil claro do sujeito e movimento natural da cena.",
  },
  {
    id: "camera-close-up",
    label: "Close-up",
    group: "Câmera",
    text: "Close-up, foco nos detalhes essenciais, profundidade de campo rasa.",
  },
  {
    id: "camera-wide",
    label: "Plano geral",
    group: "Câmera",
    text: "Plano geral, sujeito inserido no ambiente, mostrando escala e contexto.",
  },
  {
    id: "camera-dolly",
    label: "Movimento dolly",
    group: "Câmera",
    text: "Movimento dolly suave em direção ao sujeito, sem mudanças bruscas de enquadramento.",
  },
  {
    id: "camera-tracking",
    label: "Câmera em acompanhamento",
    group: "Câmera",
    text: "Câmera em acompanhamento lateral, mantendo o sujeito no centro e a velocidade constante.",
  },
  {
    id: "day",
    label: "Cena de dia",
    group: "Hora e iluminação",
    text: "Cena de dia, luz natural clara, sombras suaves e cores realistas.",
  },
  {
    id: "night",
    label: "Cena de noite",
    group: "Hora e iluminação",
    text: "Cena de noite, iluminação controlada, sombras profundas e contraste natural.",
  },
  {
    id: "sunset",
    label: "Pôr do sol",
    group: "Hora e iluminação",
    text: "Cena ao pôr do sol, luz dourada lateral, contraluz suave e atmosfera quente.",
  },
  {
    id: "indoor",
    label: "Cena interna",
    group: "Hora e iluminação",
    text: "Cena interna, iluminação ambiente coerente, sombras realistas e controle de exposição.",
  },
  {
    id: "soft-light",
    label: "Iluminação suave",
    group: "Hora e iluminação",
    text: "Iluminação suave e difusa, sem sombras duras, mantendo detalhes visíveis.",
  },
  {
    id: "backlight",
    label: "Contraluz",
    group: "Hora e iluminação",
    text: "Contraluz definido, bordas iluminadas, fundo separado do sujeito e exposição equilibrada.",
  },
  {
    id: "cinematic",
    label: "Atmosfera cinematográfica",
    group: "Atmosfera",
    text: "Atmosfera cinematográfica, composição cuidadosa, profundidade de campo e gradação realista.",
  },
  {
    id: "realistic",
    label: "Estilo realista",
    group: "Atmosfera",
    text: "Estilo realista, texturas naturais, física plausível e ausência de elementos artificiais.",
  },
  {
    id: "dreamlike",
    label: "Atmosfera onírica",
    group: "Atmosfera",
    text: "Atmosfera onírica, movimento suave, luz difusa e sensação de sonho sem distorcer o sujeito.",
  },
];

export function appendSceneShortcut(
  currentPrompt: string,
  shortcutId: string,
  maxLength = 6000,
) {
  const shortcut = sceneShortcuts.find((item) => item.id === shortcutId);
  if (!shortcut) return currentPrompt;

  const current = currentPrompt.trim();
  const combined = current
    ? `${current}\n\n${shortcut.text}`
    : shortcut.text;
  return combined.slice(0, maxLength);
}
