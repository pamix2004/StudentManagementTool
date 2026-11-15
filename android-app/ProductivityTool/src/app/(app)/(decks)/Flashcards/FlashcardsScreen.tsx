import { fetchApi } from "@/lib/apiClient";
import { Deck } from "@/lib/types";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View, StyleSheet, TextInput, Pressable, Button } from "react-native";




export default function FlashcardsScreen() {
  const { deckId,deckTitle} = useLocalSearchParams();

  const[isEditing,setIsEditing] = useState<boolean>(false);

   


  console.log(`deckId=${deckId}`);
   
    if(isEditing){
        return (
            <View>
                <Text>It's being edited</Text>
                <Button title="Cancel" onPress={()=>setIsEditing(false)}>
                    
                </Button>
            </View>
        )
    }
    else{
        return(
                    <View style={styles.container}>
        

        <Text>Flashcard screen</Text>

        <View style={styles.deckContainer}>
            <Pressable onPress={()=>{setIsEditing(true)}}>
                <Text>{deckTitle}</Text>
            </Pressable>
            
            <TextInput placeholder="Value"></TextInput>     
        </View>

    </View>
        )
    }


}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  deckContainer: {
        backgroundColor: 'grey',
        padding:20
  }
});
