// The background task has to be defined before the app starts, so it also exists when Android runs the JS bundle
// for a push notification while the app is closed.
import "./src/lib/backgroundNotifications";
import "expo-router/entry";
