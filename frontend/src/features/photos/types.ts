export type Photo = {
  id: string;
  originalFilename: string;
  contentType: string;
  sizeBytes: number;
  caption: string | null;
  sortOrder: number;
  createdAt: string;
};

export const MAX_PHOTOS = 15;

export const MAX_CAPTION_LENGTH = 255;
