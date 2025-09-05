"use client";
import { auth } from "@/firebase/client";
import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  signOut as firebaseSignOut,
  signInWithPopup,
  User,
} from "firebase/auth";

// Define the shape of your authentication state
interface AuthState {
  user: User | null;
  isUserLoggedIn: boolean;
  status: "idle" | "loading" | "succeeded" | "failed"; // For async operation status
  error: string | null;
}

// Initial state for the auth slice
const initialState: AuthState = {
  user: null,
  isUserLoggedIn: false,
  status: "idle",
  error: null,
};

// Async Thunks for Firebase operations
// These handle the asynchronous nature of Firebase calls and update the state
// based on pending, fulfilled, or rejected status.

export const signInUser = createAsyncThunk(
  "auth/signIn",
  async (
    { email, password }: { email: string; password: string },
    { rejectWithValue }
  ) => {
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );
      return userCredential.user?.toJSON(); // Return a serializable version of the user object
    } catch (error: any) {
      console.error("Error signing in:", error);
      return rejectWithValue(error.message);
    }
  }
);

export const signUpUser = createAsyncThunk(
  "auth/signUp",
  async (
    {
      email,
      password,
      displayName,
    }: { email: string; password: string; displayName: string },
    { rejectWithValue }
  ) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );
      if (displayName) {
        await updateProfile(userCredential.user, { displayName });
      }
      return userCredential.user?.toJSON(); // Return a serializable version of the user object
    } catch (error: any) {
      console.error("Error signing up:", error);
      return rejectWithValue(error.message);
    }
  }
);

export const signOutUser = createAsyncThunk(
  "auth/signOut",
  async (_, { rejectWithValue }) => {
    try {
      await firebaseSignOut(auth);
      return true; // Indicate success
    } catch (error: any) {
      console.error("Error signing out:", error);
      return rejectWithValue(error.message);
    }
  }
);

export const signInWithGoogle = createAsyncThunk(
  "auth/signInWithGoogle",
  async (_, { rejectWithValue }) => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      return result.user?.toJSON(); // Return a serializable version of the user object
    } catch (error: any) {
      console.error("Error signing in with Google:", error);
      return rejectWithValue(error.message);
    }
  }
);

// Create the auth slice
const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    // Reducer for when Firebase auth state changes (e.g., initial load, user logs out externally)
    setAuthState: (state, action: PayloadAction<{ user: User | null }>) => {
      state.user = action.payload.user;
      state.isUserLoggedIn = !!action.payload.user;
      state.status = "idle"; // Reset status after auth state change
      state.error = null; // Clear error
    },
    // You can add other synchronous reducers here if needed
    clearAuthError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // signInUser
      .addCase(signInUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(signInUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload as User; // Cast back to User type after toJSON
        state.isUserLoggedIn = true;
      })
      .addCase(signInUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload as string; // Payload is the error message
        state.isUserLoggedIn = false;
        state.user = null;
      })
      // signUpUser
      .addCase(signUpUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(signUpUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload as User;
        state.isUserLoggedIn = true;
      })
      .addCase(signUpUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload as string;
        state.isUserLoggedIn = false;
        state.user = null;
      })
      // signOutUser
      .addCase(signOutUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(signOutUser.fulfilled, (state) => {
        state.status = "succeeded";
        state.user = null;
        state.isUserLoggedIn = false;
      })
      .addCase(signOutUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload as string;
      })
      // signInWithGoogle
      .addCase(signInWithGoogle.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(signInWithGoogle.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload as User;
        state.isUserLoggedIn = true;
      })
      .addCase(signInWithGoogle.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload as string;
        state.isUserLoggedIn = false;
        state.user = null;
      });
  },
});

export const { setAuthState, clearAuthError } = authSlice.actions;

export default authSlice.reducer;
