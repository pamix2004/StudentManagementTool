import { Deck } from "../types";
import { fetchApi } from "../apiClient";

  export async function getDecks():Promise<Deck[]>{
    const response = await fetchApi("http://10.10.10.167:8080/core-service/deck",);
    const decks = await response.json();

    return decks;

  }