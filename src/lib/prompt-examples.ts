export type PromptExampleCategory =
  | "Geração de vídeos"
  | "Geração de imagens"
  | "Áudio e música"
  | "Análise e consistência visual";

export type PromptExample = {
  id: string;
  title: string;
  description: string;
  category: PromptExampleCategory;
  objective: string;
  prompt: string;
  language: "English" | "Português";
  recommendedTool: string;
  toolStatus: "Validação oficial pendente";
  referenceImages: string;
  settings: string;
  negativePrompt: string;
  notes: string;
};

export const promptExampleCategories: Array<
  "Todas" | PromptExampleCategory
> = [
  "Todas",
  "Geração de vídeos",
  "Geração de imagens",
  "Áudio e música",
  "Análise e consistência visual",
];

export const promptExamples: PromptExample[] = [
  {
    id: "video-photo-cinematic",
    title: "Transformar uma fotografia em cena cinematográfica",
    description:
      "Converte uma fotografia estática em uma cena de vídeo com movimento natural, profundidade e linguagem cinematográfica.",
    category: "Geração de vídeos",
    objective:
      "Criar uma cena de vídeo baseada em uma única fotografia, preservando sua composição e identidade visual.",
    prompt:
      "Create a cinematic video from the provided still photograph. Preserve the exact composition, subject identity, wardrobe, environment, lighting direction, and color palette. Add subtle realistic motion: slow camera push-in, natural breathing, gentle hair movement, and restrained environmental animation. Use shallow depth of field, realistic parallax, physically accurate shadows, and smooth 24 fps motion. Avoid sudden camera changes, morphing, distorted anatomy, duplicated objects, flickering, text, and artificial-looking movement.",
    language: "English",
    recommendedTool: "Kling AI",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Uma fotografia principal em alta resolução, preferencialmente sem texto e com o sujeito claramente separado do fundo.",
    settings:
      "Usar proporção do arquivo de referência quando possível. Confirmar duração, qualidade e modo Image-to-Video na documentação oficial.",
    negativePrompt:
      "distorted face, altered identity, warped clothes, extra limbs, duplicated objects, flicker, jitter, text artifacts, unnatural motion",
    notes:
      "Use a fotografia como referência principal. Não peça mudanças de identidade ou vestimenta sem informar isso claramente.",
  },
  {
    id: "video-character-night-city",
    title: "Personagem caminhando em uma cidade à noite",
    description:
      "Produz uma caminhada urbana noturna com continuidade do personagem, luzes realistas e câmera estável.",
    category: "Geração de vídeos",
    objective:
      "Gerar uma sequência de personagem caminhando por uma cidade noturna com consistência visual.",
    prompt:
      "A cinematic night scene of the reference character walking through a rainy modern city street. Preserve the character's face, hairstyle, body proportions, clothing, and accessories exactly. Use realistic neon reflections on wet pavement, soft volumetric light, shallow depth of field, and subtle atmospheric mist. Camera: smooth tracking shot at eye level, following beside the character with a gentle parallax effect. Natural gait, controlled arm swing, believable foot contact, and stable clothing physics. Keep the character centered, maintain consistent lighting, and avoid identity changes.",
    language: "English",
    recommendedTool: "Kling AI",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Imagem frontal do personagem e, se disponível, imagem lateral para preservar identidade e roupa.",
    settings:
      "Proporção 16:9 ou 9:16 conforme o destino. Confirmar duração e controle de câmera na documentação oficial.",
    negativePrompt:
      "face replacement, identity drift, changed clothes, warped limbs, floating feet, duplicated pedestrians, camera shake, oversaturated neon, text, logos",
    notes:
      "Para maior consistência, use a mesma imagem de referência em todas as cenas e descreva a roupa em palavras.",
  },
  {
    id: "video-product-showcase",
    title: "Apresentação cinematográfica de produto",
    description:
      "Cria uma apresentação premium de produto com iluminação controlada, movimento de câmera e detalhes.",
    category: "Geração de vídeos",
    objective:
      "Apresentar um produto com linguagem comercial cinematográfica e sem alterar sua forma.",
    prompt:
      "Create a premium cinematic product showcase using the provided product image. Preserve the exact shape, proportions, logo, materials, and colors. Place the product on a clean reflective surface with controlled studio lighting, soft rim light, realistic highlights, and a subtle premium atmosphere. Camera: slow orbit around the product, followed by a controlled macro push toward a key detail. Smooth easing, no sudden movement, accurate reflections, and physically believable shadows. Keep the product dominant in frame and avoid adding new labels or objects.",
    language: "English",
    recommendedTool: "PixVerse",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Foto limpa do produto em fundo neutro, preferencialmente com resolução alta.",
    settings:
      "Confirmar proporção, duração, modo de movimento e suporte a imagem inicial na plataforma.",
    negativePrompt:
      "changed logo, distorted product, incorrect proportions, extra parts, text artifacts, unrealistic reflections, flicker, abrupt camera movement",
    notes:
      "Não peça alteração de logo ou embalagem. Se o produto tiver detalhes pequenos, inclua uma imagem adicional em close.",
  },
  {
    id: "video-social-ad",
    title: "Vídeo publicitário para redes sociais",
    description:
      "Estrutura um anúncio curto, direto e visualmente forte para formatos verticais.",
    category: "Geração de vídeos",
    objective:
      "Gerar um anúncio vertical com gancho imediato, produto central e ritmo adequado para redes sociais.",
    prompt:
      "Create a high-impact vertical social media advertisement from the provided reference. Open with a strong visual hook in the first second, then reveal the product or main subject clearly. Use bold but believable lighting, crisp details, fast editorial pacing, and a smooth sequence of three controlled camera moves. Keep the subject sharply visible, preserve brand colors and product identity, and maintain a clean composition with generous negative space for future text overlays. Avoid clutter, excessive effects, and unrealistic transformations.",
    language: "English",
    recommendedTool: "Google Flow",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Produto, personagem ou cena principal; imagem adicional para composição com espaço para texto.",
    settings:
      "Proporção 9:16. Confirmar duração máxima e recursos de câmera na plataforma.",
    negativePrompt:
      "busy composition, unreadable subject, altered brand, fake labels, distorted hands, excessive motion blur, rapid camera cuts, text artifacts",
    notes:
      "Deixe espaço para legenda ou CTA. Use o prompt principal e adicione o texto final somente na ferramenta de edição.",
  },
  {
    id: "video-action-camera",
    title: "Cena de ação com movimentos de câmera",
    description:
      "Cria uma cena de ação dinâmica, mantendo continuidade e evitando movimentos impossíveis.",
    category: "Geração de vídeos",
    objective:
      "Produzir ação intensa com câmera controlada e movimentação física plausível.",
    prompt:
      "Create a dynamic action sequence using the reference character and environment. Preserve identity, wardrobe, props, and scene geography. Use a controlled handheld camera with subtle stabilization, one clear dolly-in, a quick but readable lateral tracking move, and a final locked-off reveal. Motion must be physically plausible: correct weight distribution, natural foot placement, believable momentum, and consistent object contact. Maintain spatial continuity across the sequence and avoid teleportation, duplicated limbs, warped props, or accidental camera resets.",
    language: "English",
    recommendedTool: "Hailuo AI",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Imagem do personagem, imagem do ambiente e, quando possível, imagem do objeto ou prop principal.",
    settings:
      "Confirmar duração, modo de câmera e suporte a múltiplas referências na plataforma.",
    negativePrompt:
      "teleporting character, identity change, warped limbs, impossible physics, duplicated props, disorienting camera, motion blur overload, flicker",
    notes:
      "Descreva uma ação única e clara. Ações complexas demais tendem a perder continuidade.",
  },
  {
    id: "video-image-sequence",
    title: "Transformar uma sequência de imagens em narrativa visual",
    description:
      "Conecta várias imagens em uma narrativa coerente, preservando personagens e ambiente.",
    category: "Geração de vídeos",
    objective:
      "Criar uma sequência visual contínua a partir de imagens independentes.",
    prompt:
      "Create a coherent visual narrative from the provided sequence of reference images. Use the first image as the opening composition and preserve the character identity, wardrobe, environment, color palette, lighting direction, and visual style throughout. Transition between images with controlled motion, consistent spatial logic, and one clear narrative beat per shot. Use subtle camera movement, natural parallax, and smooth continuity. Do not invent new characters, change the main subject, or reinterpret the environment between frames.",
    language: "English",
    recommendedTool: "Magic Light AI",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Sequência organizada de 3 a 6 imagens, na ordem narrativa desejada.",
    settings:
      "Confirmar quantidade de imagens aceitas, duração por cena e modo de sequência na plataforma.",
    negativePrompt:
      "identity drift, changed location, inconsistent lighting, new characters, abrupt scene changes, warped subject, duplicated objects",
    notes:
      "Nomeie as imagens na ordem correta e descreva a intenção de cada cena antes de gerar.",
  },
  {
    id: "image-cinematic-portrait",
    title: "Retrato cinematográfico realista",
    description:
      "Gera um retrato realista com luz cinematográfica, textura natural e composição profissional.",
    category: "Geração de imagens",
    objective:
      "Criar um retrato realista de alta qualidade, sem alterar a identidade da referência.",
    prompt:
      "Ultra-realistic cinematic portrait of the reference person, preserving exact facial identity, skin tone, hairstyle, age appearance, and wardrobe. Three-quarter angle, medium close-up, soft directional key light from the left, subtle rim light, natural skin texture, realistic pores, controlled contrast, and a softly defocused urban background. Use a 85mm portrait lens look, accurate eye reflections, natural color grading, and professional editorial composition. No beauty retouching that changes facial structure.",
    language: "English",
    recommendedTool: "Leonardo AI",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Retrato frontal ou três-quartos com boa iluminação e rosto visível.",
    settings:
      "Usar alta qualidade quando disponível. Confirmar proporção e modo de referência na plataforma.",
    negativePrompt:
      "face replacement, plastic skin, over-smoothed texture, altered age, changed eye color, asymmetrical face, extra teeth, deformed ears, text, watermark",
    notes:
      "Se a identidade for crítica, use uma imagem de referência clara e evite pedir mudanças faciais.",
  },
  {
    id: "image-anime-character",
    title: "Personagem em estilo anime",
    description:
      "Cria um personagem anime coerente com identidade visual e paleta definida.",
    category: "Geração de imagens",
    objective:
      "Produzir uma imagem anime consistente com aparência, roupa e expressão do personagem.",
    prompt:
      "Create a polished anime character illustration based on the reference. Preserve the character's facial structure, hair color and shape, eye color, clothing, accessories, and distinctive features. Use clean line art, expressive eyes, controlled cel shading, balanced proportions, subtle texture, and a cinematic background that supports the character without overpowering it. Maintain a cohesive anime style, strong silhouette, and clear readable design.",
    language: "English",
    recommendedTool: "Ideogram",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Imagem do personagem e uma referência opcional do estilo anime desejado.",
    settings:
      "Confirmar suporte a referência visual, proporção e qualidade na plataforma.",
    negativePrompt:
      "wrong character identity, inconsistent hair, altered clothes, extra fingers, deformed face, muddy outlines, noisy shading, watermark, text",
    notes:
      "Se quiser um estilo específico, descreva apenas o estilo visual e não copie o trabalho de um artista protegido.",
  },
  {
    id: "image-product-photo",
    title: "Fotografia profissional de produto",
    description:
      "Cria uma fotografia comercial de produto com fundo limpo e iluminação precisa.",
    category: "Geração de imagens",
    objective:
      "Gerar uma fotografia de produto fiel ao objeto e adequada para anúncio.",
    prompt:
      "Professional studio product photography of the provided object. Preserve exact dimensions, materials, logo, color, labels, and surface details. Use a seamless neutral background, controlled softbox lighting, gentle rim light, accurate reflections, realistic shadows, and crisp product edges. Composition: centered three-quarter view with generous negative space for a future headline. Photorealistic, commercial catalog quality, no artificial embellishments.",
    language: "English",
    recommendedTool: "Leonardo AI",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Foto do produto com fundo neutro e visão clara de todas as faces importantes.",
    settings:
      "Confirmar proporção e modo de imagem de referência na plataforma.",
    negativePrompt:
      "changed logo, incorrect proportions, missing parts, warped packaging, fake labels, unrealistic reflections, blur, text, watermark",
    notes:
      "Para produtos com texto, use uma imagem limpa e confirme a capacidade de preservar textos na plataforma.",
  },
  {
    id: "image-futuristic-city",
    title: "Cenário futurista",
    description:
      "Cria uma cidade futurista detalhada, com arquitetura coerente e atmosfera cinematográfica.",
    category: "Geração de imagens",
    objective:
      "Gerar um cenário futurista original com composição, escala e iluminação consistentes.",
    prompt:
      "A wide cinematic view of a plausible futuristic city, with coherent architectural language, layered transportation routes, dense but readable urban scale, and a restrained palette of cool blue, graphite, and warm accent light. Use realistic atmospheric perspective, detailed materials, believable infrastructure, and controlled environmental storytelling. Composition: wide-angle establishing shot from an elevated viewpoint, with a clear focal point and negative space for interface elements. Avoid generic sci-fi clichés.",
    language: "English",
    recommendedTool: "Ideogram",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Opcional: referência de arquitetura, paleta ou estilo visual.",
    settings:
      "Proporção ampla para cena de estabelecimento. Confirmar resolução e qualidade disponível.",
    negativePrompt:
      "random floating buildings, impossible structures, excessive neon, clutter, duplicate towers, text, logos, low-detail assets",
    notes:
      "Use referências apenas para estilo e paleta. Não atribua características reais a uma cidade inexistente.",
  },
  {
    id: "image-photo-to-illustration",
    title: "Transformação de fotografia em ilustração",
    description:
      "Transforma uma fotografia em ilustração preservando identidade e composição.",
    category: "Geração de imagens",
    objective:
      "Converter uma foto em ilustração com estilo definido, sem alterar o sujeito.",
    prompt:
      "Transform the provided photograph into a polished illustration while preserving the subject's identity, pose, wardrobe, environment, composition, and major visual relationships. Use consistent line weight, intentional color simplification, controlled texture, and a coherent illustrated style. Maintain recognizable facial features and accurate proportions. Do not reinterpret the person or add new elements.",
    language: "English",
    recommendedTool: "Leonardo AI",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Fotografia principal com iluminação clara e sujeito bem definido.",
    settings:
      "Confirmar suporte a imagem de referência e o nível de fidelidade disponível.",
    negativePrompt:
      "changed face, altered clothing, incorrect pose, extra limbs, inconsistent style, noisy texture, text, watermark",
    notes:
      "Se o estilo for específico, descreva características visuais gerais em vez de copiar um artista.",
  },
  {
    id: "image-character-consistency",
    title: "Criação de personagem com identidade visual consistente",
    description:
      "Gera múltiplas imagens do mesmo personagem mantendo rosto, roupa e características.",
    category: "Geração de imagens",
    objective:
      "Criar uma identidade visual consistente para uso em diferentes cenas.",
    prompt:
      "Create a consistent character sheet from the provided reference. Preserve exact face shape, skin tone, eye color, hair shape and color, age appearance, body proportions, clothing, accessories, and distinctive features. Show the character in a neutral pose with clear front, side, and three-quarter views. Use identical lighting, palette, and rendering style across all views. Maintain readable character traits and avoid stylistic drift.",
    language: "English",
    recommendedTool: "Leonardo AI",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Uma imagem clara do personagem e, se possível, uma imagem lateral.",
    settings:
      "Confirmar suporte a múltiplas referências e geração de várias vistas.",
    negativePrompt:
      "identity drift, changed hair, changed clothes, altered face, inconsistent proportions, extra accessories, duplicate character, text",
    notes:
      "Use sempre as mesmas palavras de descrição e imagens de referência para novas cenas.",
  },
  {
    id: "audio-cinematic-score",
    title: "Criar uma trilha sonora cinematográfica",
    description:
      "Cria uma descrição detalhada para uma trilha cinematográfica com evolução emocional.",
    category: "Áudio e música",
    objective:
      "Gerar instruções para uma trilha original com tensão, evolução e final controlado.",
    prompt:
      "Create an original cinematic instrumental score for a suspenseful scene. Begin with a sparse low-frequency texture and distant tonal pulses. Gradually introduce restrained strings, a subtle rhythmic pulse, and high-register metallic accents. Build tension without becoming aggressive, then resolve into a brief emotional release. Maintain a clean dynamic range, no vocals, no recognizable songs, and no copyrighted melodic material.",
    language: "English",
    recommendedTool: "Pendente de validação",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Opcional: imagem ou descrição da cena para orientar atmosfera.",
    settings:
      "Confirmar duração, formato, BPM e controle de instrumentos na plataforma.",
    negativePrompt:
      "vocals, copyrighted melody, sudden volume spikes, harsh percussion, distorted mix, clipping, noise",
    notes:
      "Use a descrição como prompt e confirme se a ferramenta aceita duração, BPM ou instrumentos.",
  },
  {
    id: "audio-relaxing-ambient",
    title: "Criar música ambiente relaxante",
    description:
      "Gera uma música ambiente contínua, suave e sem elementos comerciais.",
    category: "Áudio e música",
    objective:
      "Criar uma atmosfera relaxante para vídeos, meditação ou ambientes.",
    prompt:
      "Create an original relaxing ambient soundscape with soft evolving pads, gentle harmonic movement, distant warm textures, and minimal rhythmic elements. Use a calm tempo, spacious stereo image, smooth transitions, low dynamic contrast, and no vocals. The composition should remain unobtrusive, seamless, and suitable for looping without an obvious start or end.",
    language: "English",
    recommendedTool: "Pendente de validação",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Não obrigatória. Uma imagem pode orientar a atmosfera visual.",
    settings:
      "Confirmar duração, loop, formato e possibilidade de exportação na plataforma.",
    negativePrompt:
      "vocals, sudden drums, aggressive bass, distortion, clipping, abrupt transitions, recognizable song",
    notes:
      "Evite solicitar “música de outro artista”; descreva características sonoras gerais.",
  },
  {
    id: "audio-professional-narration",
    title: "Criar voz narrativa profissional",
    description:
      "Produz instruções para uma narração clara, natural e com interpretação controlada.",
    category: "Áudio e música",
    objective:
      "Gerar uma narração profissional com ritmo, emoção e pronúncia consistentes.",
    prompt:
      "Narrate the following script in a clear, natural, professional Brazilian Portuguese voice. Tone: calm and credible, with subtle warmth. Pace: measured, around 150 words per minute, with intentional pauses after key ideas. Emphasize only the most important words, avoid exaggerated drama, and keep pronunciation precise. Preserve the meaning of every sentence and do not add introductions, explanations, or extra text.",
    language: "Português",
    recommendedTool: "ElevenLabs",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Não necessária.",
    settings:
      "Confirmar idioma, voz, velocidade, estabilidade e permissões de uso na plataforma.",
    negativePrompt:
      "robotic delivery, exaggerated emotion, incorrect pronunciation, added words, repeated phrases, background noise",
    notes:
      "Inclua o texto da narração abaixo do prompt e confirme a disponibilidade de voz e idioma.",
  },
  {
    id: "audio-sound-effects",
    title: "Criar efeitos sonoros para uma cena",
    description:
      "Gera uma descrição de efeitos sonoros sincronizados com ação e ambiente.",
    category: "Áudio e música",
    objective:
      "Produzir efeitos sonoros realistas e organizados por camadas.",
    prompt:
      "Create a realistic sound-effects design for a nighttime urban scene. Include distant traffic ambience, light rain on pavement, footsteps with natural contact, a passing vehicle, and a subtle metallic reflection. Keep each layer spatially coherent, avoid excessive loudness, and ensure clean transitions. The result should support the visual scene without overpowering dialogue or music.",
    language: "English",
    recommendedTool: "Pendente de validação",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Opcional: frame da cena para orientar ambiente e ação.",
    settings:
      "Confirmar duração, formato, mistura e possibilidades de geração por camadas.",
    negativePrompt:
      "music, dialogue, loud jumps, clipping, artificial impacts, unrealistic echoes, excessive reverb",
    notes:
      "Para cenas complexas, peça efeitos separados por camada e combine-os na edição.",
  },
  {
    id: "analysis-reference-detailed",
    title: "Analisar uma imagem de referência detalhadamente",
    description:
      "Analisa uma imagem real sem inventar características fora do que é visível.",
    category: "Análise e consistência visual",
    objective:
      "Extrair informações visuais úteis para criar prompts de geração.",
    prompt:
      "Analyze the provided reference image in detail. Describe only what is visibly present. Identify the main subject, face and body characteristics, hairstyle, wardrobe, accessories, environment, background objects, camera angle, perspective, focal length impression, lighting direction, color palette, composition, texture, atmosphere, and visual style. Separate confirmed observations from uncertain details. Do not invent unseen features, identity, biography, or hidden objects.",
    language: "Português",
    recommendedTool: "Flatkey multimodal",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Uma imagem clara, sem cortes importantes no sujeito.",
    settings:
      "Usar uma imagem por análise quando possível. Confirmar suporte do modelo atual a visão.",
    negativePrompt:
      "invented details, assumed identity, unsupported biography, guessed objects, exaggerated style",
    notes:
      "Use esta análise como base para prompts posteriores, não como descrição definitiva de fatos.",
  },
  {
    id: "analysis-video-scenes",
    title: "Analisar um vídeo de referência por cenas e movimentos",
    description:
      "Organiza um vídeo em cenas, movimentos, câmera e continuidade visual.",
    category: "Análise e consistência visual",
    objective:
      "Criar uma descrição técnica de cenas para gerar prompts coerentes.",
    prompt:
      "Analyze the provided video reference by scenes. For each scene, describe the visible subject, action, camera movement, framing, perspective, lighting, environment, pacing, transitions, and continuity cues. Identify changes in costume, location, color palette, and composition. Separate confirmed observations from uncertain details. Do not invent dialogue, story elements, or actions that are not visible.",
    language: "Português",
    recommendedTool: "Pendente de validação",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Vídeo de referência ou frames representativos, conforme suporte da plataforma.",
    settings:
      "Confirmar suporte a vídeo, limites de duração e quantidade de frames.",
    negativePrompt:
      "invented dialogue, guessed story, unsupported actions, false continuity details",
    notes:
      "Quando o provedor não aceitar vídeo, use frames-chave selecionados manualmente.",
  },
  {
    id: "analysis-character-identity",
    title: "Preservar a identidade visual de um personagem",
    description:
      "Extrai características estáveis para manter consistência em novas cenas.",
    category: "Análise e consistência visual",
    objective:
      "Documentar características visuais que devem permanecer iguais.",
    prompt:
      "Analyze the reference images of the same character and extract a precise visual consistency profile. Identify confirmed traits such as face shape, skin tone, eye color, hair shape and color, age appearance, body proportions, clothing, accessories, distinctive marks, and visual style. Separate stable traits from variable elements such as pose, expression, lighting, and camera angle. Do not invent traits that are not visible.",
    language: "Português",
    recommendedTool: "Flatkey multimodal",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Duas ou mais imagens do mesmo personagem em poses e iluminações diferentes.",
    settings:
      "Confirmar suporte a múltiplas imagens no modelo utilizado.",
    negativePrompt:
      "invented scars, guessed age, altered identity, inferred wardrobe, unsupported accessories",
    notes:
      "Use o perfil criado como contexto fixo em prompts posteriores.",
  },
  {
    id: "analysis-character-angles",
    title: "Criar prompts para diferentes ângulos do mesmo personagem",
    description:
      "Gera prompts consistentes para frontal, perfil, três-quartos e plano geral.",
    category: "Análise e consistência visual",
    objective:
      "Criar diferentes enquadramentos mantendo a identidade do personagem.",
    prompt:
      "Using the character consistency profile and reference images, create four separate prompts: front view, side profile, three-quarter view, and full-body view. Preserve the exact face, hair, skin tone, clothing, accessories, body proportions, and visual style. Describe the camera angle, lens impression, framing, pose, lighting, and background for each view. Do not change identity or add new accessories.",
    language: "English",
    recommendedTool: "Pendente de validação",
    toolStatus: "Validação oficial pendente",
    referenceImages:
      "Perfil visual do personagem e uma imagem de referência clara.",
    settings:
      "Confirmar suporte a múltiplos resultados e proporção na plataforma.",
    negativePrompt:
      "identity drift, changed clothing, altered face, inconsistent proportions, extra accessories, wrong camera angle",
    notes:
      "Use os quatro prompts em uma mesma sessão ou plataforma para facilitar comparação.",
  },
];

export function serializePromptExample(example: PromptExample) {
  return [
    `Descrição: ${example.description}`,
    `Objetivo: ${example.objective}`,
    `Idioma do prompt: ${example.language}`,
    `Ferramenta recomendada: ${example.recommendedTool}`,
    `Status da recomendação: ${example.toolStatus}`,
    `Imagens de referência necessárias: ${example.referenceImages}`,
    `Configurações sugeridas: ${example.settings}`,
    "",
    "PROMPT:",
    example.prompt,
    "",
    `PROMPT NEGATIVO: ${example.negativePrompt}`,
    "",
    `OBSERVAÇÕES: ${example.notes}`,
  ].join("\n");
}
