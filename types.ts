export enum CardLanguage {
  ENGLISH = 'English',
  JAPANESE = 'Japanese',
  CHINESE = 'Chinese',
  OTHER = 'Other'
}

export enum LoadingState {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR'
}

export interface BoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

export interface PokemonCardData {
  name: string;
  hp?: string;
  types: string[];
  rarity: string;
  series: string;
  setName: string;
  cardNumber: string;
  language: CardLanguage;
  artist?: string;
  marketPriceEstimate?: string;
}

export interface ScannedCard extends PokemonCardData {
  id: string;
  imageUrl: string; // Base64 or Blob URL
  dateAdded: number;
}

export interface CollectionStats {
  totalCards: number;
  uniqueSets: number;
  byLanguage: Record<string, number>;
}