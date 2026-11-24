import { StyleSheet } from "react-native";

// Shared by the "New event" and "Edit event" forms, so both look the same.
export const formStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FBF7F2",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E8D5C4",
  },
  heading: {
    fontSize: 18,
    fontWeight: "700",
    color: "#3D2E22",
  },
  headerAction: {
    fontSize: 16,
    color: "#C2652A",
  },
  headerActionPrimary: {
    fontWeight: "700",
  },
  form: {
    padding: 16,
    gap: 12,
  },
  timeLabel: {
    fontSize: 15,
    color: "#7A6A5C",
  },
  input: {
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: "#3D2E22",
  },
  descriptionInput: {
    minHeight: 120,
  },
  error: {
    color: "#B3261E",
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#3D2E22",
  },
  sectionHint: {
    fontWeight: "400",
    color: "#7A6A5C",
  },
  message: {
    fontSize: 15,
    color: "#7A6A5C",
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 16,
    backgroundColor: "#F3E4D6",
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 15,
    color: "#7A4A26",
  },
  // A tag picked for a new event.
  chipSelected: {
    borderColor: "#C2652A",
    backgroundColor: "#C2652A",
  },
  chipSelectedText: {
    color: "#FFFFFF",
  },
  // A tag that can still be added to the event.
  chipAdd: {
    borderStyle: "dashed",
    backgroundColor: "#FFFFFF",
  },
  chipRemove: {
    fontSize: 18,
    lineHeight: 20,
    color: "#B3261E",
  },
  disabled: {
    opacity: 0.5,
  },
  // The "Delete" button at the bottom of the "Edit event" form and of the kanban card details.
  deleteButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#E8C4C0",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    paddingVertical: 12,
    marginTop: 8,
  },
  deleteText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#B3261E",
  },
});
