import { fetchApi } from "@/lib/apiClient";
import { useEffect, useState } from "react";
import { Text, View, StyleSheet } from "react-native";
import { Link } from "expo-router";
import { Deck } from "@/lib/types";
import { getDecks } from "@/lib/api/decks";






export default function FlashcardDecksScreen() {
  const [deck,setDeck] = useState<Deck[] | null>(null);
  
  
  useEffect(()=>{
      async function loadDecks(){
            const fetchedDecks = await getDecks();
            setDeck(fetchedDecks);
      };
      loadDecks();
  },[]);


  
  return (
    <View style={styles.container}>
      <Text>Your decks: </Text>
      {
        deck?.map((currentDeck)=>{
          
          return   <Link href={{
          pathname:'/Flashcards/FlashcardsScreen',
          params:{deckId:currentDeck.id,deckTitle:currentDeck.title}
        }}>{currentDeck.title}</Link>;
        })
      }




    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
