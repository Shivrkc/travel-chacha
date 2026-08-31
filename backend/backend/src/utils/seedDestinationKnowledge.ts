import "dotenv/config";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";

import { connectDB } from "../config/db.js";
import { DestinationKnowledge } from "../models/DestinationKnowledge.js";

const DATASET_ROOT = path.resolve(
  process.cwd(),
  "../../dataset"
);

function getDestinationFolders(): string[] {
  if (!fs.existsSync(DATASET_ROOT)) {
    throw new Error(
      `Dataset folder not found: ${DATASET_ROOT}`
    );
  }

  return fs
    .readdirSync(DATASET_ROOT, {
      withFileTypes: true,
    })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

async function seedDestinationKnowledge() {
  console.log("======================================");
  console.log(" Travel Chacha Knowledge Importer");
  console.log("======================================");

  console.log(
    `Dataset root: ${DATASET_ROOT}`
  );

  await connectDB();

  const destinations =
    getDestinationFolders();

  console.log(
    `Found destination folders: ${destinations.join(", ")}`
  );

  let totalFiles = 0;
  let importedFiles = 0;
  let failedFiles = 0;

  for (const destination of destinations) {
    const destinationPath = path.join(
      DATASET_ROOT,
      destination
    );

    const jsonFiles = fs
      .readdirSync(destinationPath)
      .filter((file) =>
        file.toLowerCase().endsWith(".json")
      )
      .sort((a, b) =>
        a.localeCompare(b, undefined, {
          numeric: true,
        })
      );

    console.log(
      `\n[${destination}] Found ${jsonFiles.length} JSON files`
    );

    totalFiles += jsonFiles.length;

    for (const fileName of jsonFiles) {
      const filePath = path.join(
        destinationPath,
        fileName
      );

      try {
        const raw = fs.readFileSync(
          filePath,
          "utf8"
        );

        const data = JSON.parse(raw);

        await DestinationKnowledge.findOneAndUpdate(
          {
            destination:
              destination.toLowerCase(),
            sourceFile: fileName,
          },
          {
            destination:
              destination.toLowerCase(),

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

        console.log(
          `[${destination}] ✓ Imported ${fileName}`
        );
      } catch (error) {
        failedFiles++;

        console.error(
          `[${destination}] ✗ Failed ${fileName}`
        );

        console.error(error);
      }
    }
  }

  console.log("\n======================================");
  console.log(" Import Complete");
  console.log("======================================");

  console.log(`Total JSON files : ${totalFiles}`);
  console.log(`Imported/updated : ${importedFiles}`);
  console.log(`Failed           : ${failedFiles}`);

  await mongoose.disconnect();

  console.log("MongoDB connection closed.");
}

seedDestinationKnowledge().catch(
  async (error) => {
    console.error(
      "\nKnowledge import failed:",
      error
    );

    await mongoose.disconnect();

    process.exit(1);
  }
);