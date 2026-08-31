import fs from "fs";
import path from "path";
import { DatasetConfig } from "../services/dataset/DatasetConfig.js";
import { DestinationKnowledge } from "../models/DestinationKnowledge.js";

/**
 * Loads every destination video-knowledge JSON file into MongoDB.
 * This keeps the existing Goa/Rishikesh/Manali dataset folders discoverable
 * without hardcoding a single destination. Safe to run repeatedly because
 * destination + sourceFile is a unique key and records are upserted.
 */
export async function loadKnowledgeDataset(): Promise<void> {
  const datasetRoot = DatasetConfig.datasetPath;

  if (!fs.existsSync(datasetRoot)) {
    throw new Error(`[KnowledgeDatasetLoader] Dataset folder not found: ${datasetRoot}`);
  }

  const destinationFolders = fs
    .readdirSync(datasetRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));

  let totalFiles = 0;
  let importedFiles = 0;
  let failedFiles = 0;

  for (const destinationFolder of destinationFolders) {
    const destinationPath = path.join(datasetRoot, destinationFolder);

    const jsonFiles = fs
      .readdirSync(destinationPath)
      .filter((file) => file.toLowerCase().endsWith(".json"))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    if (!jsonFiles.length) continue;

    console.log(`[KnowledgeDatasetLoader] ${destinationFolder}: ${jsonFiles.length} JSON files`);
    totalFiles += jsonFiles.length;

    for (const fileName of jsonFiles) {
      const filePath = path.join(destinationPath, fileName);

      try {
        const data = JSON.parse(fs.readFileSync(filePath, "utf8"));

        await DestinationKnowledge.findOneAndUpdate(
          {
            destination: destinationFolder.toLowerCase(),
            sourceFile: fileName,
          },
          {
            destination: destinationFolder.toLowerCase(),
            sourceFile: fileName,
            sourceType: "youtube",
            data,
            status: "active",
          },
          {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true,
          }
        );

        importedFiles++;
      } catch (error) {
        failedFiles++;
        console.error(`[KnowledgeDatasetLoader] Failed ${destinationFolder}/${fileName}:`, error);
      }
    }
  }

  console.log(
    `[KnowledgeDatasetLoader] Complete: ${importedFiles}/${totalFiles} files loaded, ${failedFiles} failed.`
  );
}
