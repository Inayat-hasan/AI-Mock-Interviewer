"use client";
import {
  signInUser,
  signInWithGoogle,
  signOutUser,
  signUpUser,
} from "@/redux/slices/authSlice";
import { AppDispatch, RootState } from "@/redux/store";
import React, { FormEvent, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast, ToastContainer } from "react-toastify";
import { Circles } from "react-loader-spinner";
import {
  EyeIcon,
  EyeOffIcon,
  LogOutIcon,
  UserPlusIcon,
  MailIcon,
  LockIcon,
  CheckCircle2Icon,
  XCircleIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";

const Register = () => {
  const dispatch: AppDispatch = useDispatch();
  const { error, isUserLoggedIn, user, status } = useSelector(
    (state: RootState) => state.auth
  );
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const [loading, setLoading] = useState({
    testUser: false,
    signUp: false,
    google: false,
  });
  const router = useRouter();

  // Show toast on error or success
  useEffect(() => {
    if (error) {
      toast.error(error, { position: "top-center" });
    }
    if (status === "succeeded") {
      toast.success("Registration successful!", { position: "top-center" });
    }
    // Reset all loading states on any status change
    setLoading({ testUser: false, signUp: false, google: false });
  }, [error, status]);

  const handleSignUp = async (e: FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) {
      toast.error("Please fill all fields", { position: "top-center" });
      return;
    }
    setLoading((prev) => ({ ...prev, signUp: true }));
    dispatch(signUpUser({ email, password, displayName: name }));
  };

  const handleSignIn = async ({
    email,
    password,
  }: {
    email: string;
    password: string;
  }) => {
    setLoading((prev) => ({ ...prev, testUser: true }));
    dispatch(signInUser({ email, password }));
  };

  const handleSignOut = () => {
    setShowSignOutConfirm(true);
  };

  const confirmSignOut = () => {
    dispatch(signOutUser());
    setShowSignOutConfirm(false);
  };

  const handleSignInWithGoogle = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    setLoading((prev) => ({ ...prev, google: true }));
    dispatch(signInWithGoogle());
  };

  // Responsive, modern UI
  if (isUserLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-100 px-4">
        <div className="bg-white rounded-xl shadow-lg p-8 w-full max-w-md text-center">
          <UserPlusIcon className="mx-auto mb-2 text-blue-500" size={40} />
          <h2 className="text-2xl font-bold mb-2">
            Welcome, {user?.displayName || user?.email}
          </h2>
          <p className="text-gray-600 mb-4">Email: {user?.email}</p>
          <button
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
            onClick={() => router.push("/")}
          >
            Home
          </button>
          <button
            className="flex items-center gap-2 mx-auto px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded transition"
            onClick={handleSignOut}
          >
            <LogOutIcon size={18} /> Sign Out
          </button>
          {/* Sign out confirmation modal */}
          {showSignOutConfirm && (
            <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
              <div className="bg-white rounded-lg shadow-lg p-6 w-80 text-center">
                <XCircleIcon className="mx-auto text-red-500 mb-2" size={36} />
                <h3 className="text-lg font-semibold mb-2">
                  Are you sure you want to sign out?
                </h3>
                <div className="flex justify-center gap-4 mt-4">
                  <button
                    className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
                    onClick={() => setShowSignOutConfirm(false)}
                  >
                    Cancel
                  </button>
                  <button
                    className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
                    onClick={confirmSignOut}
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          )}
          <ToastContainer />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-100 px-4">
      <div className="bg-white rounded-xl shadow-lg p-8 w-full max-w-md">
        <h2 className="text-3xl font-bold text-center mb-6 text-blue-600 flex items-center justify-center gap-2">
          <UserPlusIcon size={28} /> Register
        </h2>
        <form onSubmit={handleSignUp} className="space-y-5">
          <div>
            <label
              htmlFor="name"
              className="flex text-gray-700 font-medium mb-1 items-center gap-1"
            >
              <UserPlusIcon size={16} /> Full Name
            </label>
            <input
              id="name"
              type="text"
              className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-300"
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
          </div>
          <div>
            <label
              htmlFor="email"
              className="flex text-gray-700 font-medium mb-1 items-center gap-1"
            >
              <MailIcon size={16} /> Email
            </label>
            <input
              id="email"
              type="email"
              className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-300"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>
          <div>
            <label
              htmlFor="password"
              className="flex text-gray-700 font-medium mb-1 items-center gap-1"
            >
              <LockIcon size={16} /> Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-300 pr-10"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-blue-500"
                onClick={() => setShowPassword((v) => !v)}
                tabIndex={-1}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOffIcon size={20} />
                ) : (
                  <EyeIcon size={20} />
                )}
              </button>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 mt-4">
            <button
              type="button"
              className="w-full flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded transition flex items-center justify-center gap-2"
              onClick={() => {
                setName("Test User");
                setEmail("testuser@example.com");
                setPassword("testpassword");
                handleSignIn({
                  email: "testuser@example.com",
                  password: "testpassword",
                });
              }}
              disabled={loading.testUser}
            >
              {loading.testUser ? (
                <Circles
                  height={20}
                  width={20}
                  color="#6366f1"
                  ariaLabel="loading"
                />
              ) : (
                <CheckCircle2Icon size={18} />
              )}
              Test User
            </button>
            <button
              type="submit"
              className="w-full flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded transition flex items-center justify-center gap-2"
              disabled={loading.signUp}
            >
              {loading.signUp ? (
                <Circles
                  height={20}
                  width={20}
                  color="#fff"
                  ariaLabel="loading"
                />
              ) : (
                <UserPlusIcon size={18} />
              )}
              Submit
            </button>
          </div>
          <div className="mt-4">
            <button
              type="button"
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded transition"
              onClick={handleSignInWithGoogle}
              disabled={loading.google}
            >
              {loading.google ? (
                <Circles
                  height={20}
                  width={20}
                  color="#fff"
                  ariaLabel="loading"
                />
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 48 48"
                >
                  <g>
                    <path
                      fill="#4285F4"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.61l6.87-6.87C35.64 2.7 30.23 0 24 0 14.82 0 6.73 5.82 2.69 14.09l8.01 6.22C12.41 13.41 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#34A853"
                      d="M46.1 24.55c0-1.64-.15-3.22-.42-4.74H24v9.01h12.42c-.54 2.91-2.18 5.38-4.65 7.04l7.19 5.6C43.98 37.13 46.1 31.34 46.1 24.55z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.7 28.31a14.5 14.5 0 0 1 0-8.62l-8.01-6.22A23.97 23.97 0 0 0 0 24c0 3.91.94 7.61 2.69 10.91l8.01-6.22z"
                    />
                    <path
                      fill="#EA4335"
                      d="M24 48c6.23 0 11.64-2.06 15.53-5.61l-7.19-5.6c-2.01 1.35-4.59 2.16-8.34 2.16-6.26 0-11.59-3.91-13.5-9.31l-8.01 6.22C6.73 42.18 14.82 48 24 48z"
                    />
                  </g>
                </svg>
              )}
              Sign In with Google
            </button>
          </div>
        </form>
        <ToastContainer />
      </div>
    </div>
  );
};

export default Register;
