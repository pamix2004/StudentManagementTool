import { StyleSheet } from "react-native";

// Shared by the small dialogs of the kanban board (rename board, rename column, add column).
export const dialogStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "rgba(61, 46, 34, 0.4)",
  },
  dialog: {
    borderRadius: 12,
    backgroundColor: "#FBF7F2",
    padding: 16,
    gap: 12,
  },
  heading: {
    fontSize: 18,
    fontWeight: "700",
    color: "#3D2E22",
  },
  label: {
    fontSize: 14,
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
  error: {
    color: "#B3261E",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 12,
    marginTop: 4,
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  cancelText: {
    fontSize: 16,
    color: "#3D2E22",
  },
  saveButton: {
    minWidth: 80,
    alignItems: "center",
    borderRadius: 8,
    backgroundColor: "#C2652A",
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  saveText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  disabled: {
    opacity: 0.5,
  },
});
