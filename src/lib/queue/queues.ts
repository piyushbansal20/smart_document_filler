import { Queue } from "bullmq";
import { createRedisConnection } from "./connection";

const connection = createRedisConnection();

export const parseQueue = new Queue("parse", { connection });
export const fillQueue = new Queue("fill", { connection });

export interface ParseJobData {
  jobId: string;
  templateId: string;
  filePath: string;
  documentType: string;
}

export interface FillJobData {
  jobId: string;
  templateId: string;
  values: Record<string, string>;
}
