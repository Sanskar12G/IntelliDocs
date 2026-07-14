import { Embeddings } from "@langchain/core/embeddings";
import { FlagEmbedding, EmbeddingModel } from "fastembed";

export class FastEmbedEmbeddings extends Embeddings {
  constructor() {
    super();

    this.modelPromise = FlagEmbedding.init({
      model: EmbeddingModel.BGESmallENV15,
    });

    console.log("✅ FastEmbed initialized");
  }

  async embedDocuments(texts) {
  const model = await this.modelPromise;

  const vectors = [];

  const iterator = model.passageEmbed(texts, 256);

  for await (const batch of iterator) {
    for (const vector of batch) {
      vectors.push(Array.from(vector));
    }
  }

  return vectors;
}

async embedQuery(text) {
  const model = await this.modelPromise;

  const vector = await model.queryEmbed(text);

  return Array.from(vector);
}
}