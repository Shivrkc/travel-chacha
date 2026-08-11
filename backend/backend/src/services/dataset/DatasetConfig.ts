import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DatasetConfig = {
  // Dataset is 5 levels up from src/services/dataset/
  datasetPath: path.resolve(__dirname, "../../../../../dataset"),
  cacheEnabled: true,
  validationEnabled: true,
  autoReload: false,
  debugMode: process.env.NODE_ENV !== "production",
} as const;
