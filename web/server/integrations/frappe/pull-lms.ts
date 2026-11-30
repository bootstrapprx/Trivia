import "dotenv/config";
import { getDb } from "../../_core/db";
import { importEducationalContent } from "../../modules/content/queries";
import { fetchTriviaFromFrappe } from "./client";

async function pullLms() {
  const catalog = await fetchTriviaFromFrappe();
  try {
    const imported = await importEducationalContent(catalog);
    console.log(
      JSON.stringify({
        received: {
          tracks: catalog.tracks.length,
          questions: catalog.questions.length,
          materials: catalog.materials?.length ?? 0,
        },
        imported,
      })
    );
  } catch {
    throw new Error("Falha ao gravar o catálogo do LMS no banco do Trivia.");
  } finally {
    await (await getDb())?.$client.end();
  }
}

pullLms().catch(error => {
  console.error(
    error instanceof Error ? error.message : "Falha na importação do LMS."
  );
  process.exitCode = 1;
});
