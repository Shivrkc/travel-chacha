import { Request, Response } from "express";
import { GoaDatasetService } from "../services/dataset/GoaDatasetService.js";

export function getGoaDatasetTest(
  _req: Request,
  res: Response
) {
  const files = GoaDatasetService.getAll();

  res.json({
    success: true,
    destination: "Goa",
    total_source_files: files.length,
    files: files.map((file) => ({
      file_name: file.fileName,
      document_id: file.data?.document_id ?? null,
      title: file.data?.metadata?.title ?? null,
    })),
  });
}