import { auth, getOptionalAppCheckToken } from './firebase';
import { CampusItem, ItemCategory } from '../types/portal';

export interface ImageDescriptionResponse {
  description: string;
  suggestedCategory: ItemCategory;
  detectedColor: string;
  detectedBrand: string;
  visibleCharacteristics: string;
}

export interface AiMatchCandidateResult {
  candidateId: string;
  confidenceScore: number;
  matchReason: string;
}

export interface ChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
}

async function getBearerHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const currentUser = auth?.currentUser;
  if (currentUser) {
    const token = await currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }
  const appCheckToken = await getOptionalAppCheckToken();
  if (appCheckToken) {
    headers['X-Firebase-AppCheck'] = appCheckToken;
  }
  return headers;
}

function toSanitizedPublicItem(item: CampusItem) {
  return {
    id: item.id,
    type: item.type,
    itemName: item.itemName,
    category: item.category,
    description: item.description,
    distinguishingFeatures: item.distinguishingFeatures,
    location: item.location,
    locationDetail: item.locationDetail,
    date: item.date,
    status: item.status,
    pickupDesk: item.pickupDesk,
  };
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Could not read image file.'));
        return;
      }
      const commaIndex = reader.result.indexOf(',');
      resolve(commaIndex >= 0 ? reader.result.slice(commaIndex + 1) : reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export async function generateItemDescriptionApi(
  file: File
): Promise<ImageDescriptionResponse> {
  const base64Data = await fileToBase64(file);
  const headers = await getBearerHeaders();

  const response = await fetch('/api/ai/describe-image', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      mimeType: file.type,
      base64Data,
    }),
  });

  const data = (await response.json()) as ImageDescriptionResponse & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || 'Failed to generate AI description.');
  }
  return data;
}

export async function runAiItemMatchingApi(
  targetItem: CampusItem,
  allItems: CampusItem[]
): Promise<AiMatchCandidateResult[]> {
  const candidates = allItems.filter(
    (candidate) =>
      candidate.id !== targetItem.id &&
      candidate.type !== targetItem.type &&
      candidate.status !== 'returned'
  );

  if (candidates.length === 0) {
    return [];
  }

  const headers = await getBearerHeaders();
  const response = await fetch('/api/ai/match-items', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      targetItem: toSanitizedPublicItem(targetItem),
      candidates: candidates.slice(0, 30).map(toSanitizedPublicItem),
    }),
  });

  const data = (await response.json()) as {
    matches?: AiMatchCandidateResult[];
    error?: string;
  };
  if (!response.ok) {
    throw new Error(data.error || 'Failed to run smart item matching.');
  }

  return Array.isArray(data.matches) ? data.matches : [];
}

export async function askCampusAssistantApi(
  messages: ChatMessageInput[],
  portalItems: CampusItem[]
): Promise<string> {
  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages,
      portalCatalog: portalItems.slice(0, 60).map(toSanitizedPublicItem),
    }),
  });

  const data = (await response.json()) as { reply?: string; error?: string };
  if (!response.ok) {
    throw new Error(data.error || 'Campus Assistant could not respond.');
  }
  return data.reply || '';
}
