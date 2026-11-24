import { Deck } from "../types";
import { fetchApi } from "../apiClient";
import { API_URL } from "@/lib/config";

  export async function getDecks():Promise<Deck[]>{
    const response = await fetchApi(`${API_URL}/core-service/deck`);
    const decks = await response.json();

    return decks;

  }