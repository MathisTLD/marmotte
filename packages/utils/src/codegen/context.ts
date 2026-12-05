import type { CommentType } from "./format";

/** What a generated file's header says: who generated it and how to comment it. */
export interface CodeGenContext {
  generator: {
    name: string;
    version: string;
  };
  commentType: CommentType;
}
