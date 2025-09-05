"use client";
import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice"; // Adjust path if authSlice.ts is in a different directory
import themeReducer from "./slices/themeSlice";
import { auth } from "@/firebase/client"; // Import your Firebase auth instance
import { onAuthStateChanged } from "firebase/auth";
import { setAuthState } from "./slices/authSlice"; // Import the action to dispatch

export const store = configureStore({
  reducer: {
    auth: authReducer,
    theme: themeReducer,
    // Add other reducers here if your app grows (e.g., posts: postsReducer)
  },
  // Adding middleware for Firebase serialization warning:
  // Firebase User object is not plain serializable, so we need to ignore it
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore these action types to prevent serialization warnings for Firebase User objects
        ignoredActions: [
          "auth/signIn/fulfilled",
          "auth/signUp/fulfilled",
          "auth/signInWithGoogle/fulfilled",
          "auth/setAuthState",
        ],
        // Ignore paths in the state that contain non-serializable data
        ignoredPaths: ["auth.user"],
      },
    }),
});

// Setup a listener for Firebase auth state changes to keep Redux store in sync
// This runs once when the store is initialized
onAuthStateChanged(auth, (firebaseUser) => {
  // Dispatch an action to update the Redux store when Firebase auth state changes
  store.dispatch(setAuthState({ user: firebaseUser }));
});

// Define RootState and AppDispatch types for better type inference in your app
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
