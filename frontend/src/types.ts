export interface Manga {
  id: string;
  title: string;
  thumbnail?: string;
  description?: string;
  genre?: string | string[];
  author?: string;
  artist?: string;
  status?: string;
  initialized?: boolean;
  url: string;
}

export interface Chapter {
  id: string;
  name: string;
  chapterNumber?: number;
  volumeNumber?: number;
  dateUpload?: number;
  scanlator?: string;
  url: string;
}

export interface Page {
  index: number;
  imageUrl?: string;
  videoUrl?: string;
  data?: string;
  title?: string;
}
