// CLIP 이미지 임베딩을 화면 스레드와 분리해서 실행하는 Web Worker (사용자 브라우저에서 동작)
import { AutoProcessor, CLIPVisionModelWithProjection, RawImage, env } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js";

env.allowLocalModels = false;
const MODEL = "Xenova/clip-vit-base-patch32";
let ready = null;

function init() {
  if (!ready) {
    ready = (async () => {
      postMessage({ progress: "AI 모델을 불러오는 중... (최초 1회, 약 90MB)" });
      const processor = await AutoProcessor.from_pretrained(MODEL);
      const model = await CLIPVisionModelWithProjection.from_pretrained(MODEL, {
        dtype: "q8",
        progress_callback: (p) => {
          if (p.status === "progress" && p.progress) postMessage({ progress: "AI 모델 다운로드 " + Math.round(p.progress) + "%" });
        },
      });
      return { processor, model };
    })();
  }
  return ready;
}

self.onmessage = async (e) => {
  const { id, url } = e.data;
  try {
    const { processor, model } = await init();
    const img = await RawImage.fromURL(url);
    const inputs = await processor(img);
    const { image_embeds } = await model(inputs);
    const v = Array.from(image_embeds.data);
    const n = Math.hypot(...v);
    postMessage({ id, vec: v.map((x) => x / n) });
  } catch (err) {
    ready = null;
    postMessage({ id, error: String(err && err.message ? err.message : err) });
  }
};
