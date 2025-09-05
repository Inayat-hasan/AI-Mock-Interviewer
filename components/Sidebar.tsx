"use client";
import { AppDispatch, RootState } from "@/redux/store";
import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  LayoutDashboard,
  LogOut,
  User,
  FileText,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Briefcase,
  Menu,
  X,
} from "lucide-react";
import { toast, ToastContainer } from "react-toastify";
import { signOutUser } from "@/redux/slices/authSlice";
import { usePathname, useRouter } from "next/navigation";
import "react-toastify/dist/ReactToastify.css";
import { toggleTheme } from "@/redux/slices/themeSlice";
import Link from "next/link";

const NavItem = ({
  isCollapsed,
  item,
  isActive,
  isDisabled,
}: {
  isCollapsed: boolean;
  item: any;
  isActive: boolean;
  isDisabled: boolean;
}) => (
  <Link
    href={!isDisabled ? item.path : "#"}
    className={`flex items-center p-3 rounded-lg transition-all duration-300 ease-in-out
        ${
          isActive
            ? "bg-indigo-600 text-white shadow-lg"
            : "text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
        }
        ${isCollapsed ? "justify-center" : "justify-start"}
        ${
          isDisabled
            ? "cursor-not-allowed opacity-50"
            : "hover:scale-105 transform"
        }`}
  >
    <item.icon
      className={`h-6 w-6 transition-transform duration-300 ${
        isActive ? "rotate-0" : ""
      }`}
    />
    {!isCollapsed && <span className="ml-4 font-medium">{item.name}</span>}
  </Link>
);

const Sidebar = ({
  isCollapsed,
  setIsCollapsed,
}: {
  isCollapsed: boolean;
  setIsCollapsed: (isCollapsed: boolean) => void;
}) => {
  const { user, isUserLoggedIn } = useSelector(
    (state: RootState) => state.auth
  );
  const { theme } = useSelector((state: RootState) => state.theme);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dispatch: AppDispatch = useDispatch();
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = () => {
    dispatch(signOutUser());
    toast.success("Logged out successfully!");
    router.push("/login");
  };

  const navItems = [
    {
      name: "Dashboard",
      icon: LayoutDashboard,
      path: "/",
      authRequired: true,
    },
    {
      name: "My Interviews",
      icon: Briefcase,
      path: "/all-interviews",
      authRequired: true,
    },
    {
      name: "Setup Interview",
      icon: FileText,
      path: "/setup-interview",
      authRequired: true,
    },
    { name: "Profile", icon: User, path: "/profile", authRequired: true },
    {
      name: "Something",
      icon: HelpCircle,
      path: "/something",
      authRequired: false,
    },
  ];

  const SidebarContent = () => (
    <div
      className={`flex flex-col h-full bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200 transition-all duration-300 ease-in-out ${
        isCollapsed ? "w-20" : "w-64"
      }`}
    >
      <div
        className={`flex items-center p-4 border-b border-gray-200 dark:border-gray-700 ${
          isCollapsed ? "justify-center" : "justify-between"
        }`}
      >
        {!isCollapsed && (
          <h1 className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            PrepAI
          </h1>
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 focus:outline-none"
        >
          {isCollapsed ? <ChevronRight /> : <ChevronLeft />}
        </button>
      </div>

      <nav className="p-4 space-y-2">
        {navItems
          .filter(
            (item) => item.authRequired === isUserLoggedIn || !item.authRequired
          )
          .map((item) => (
            <NavItem
              key={item.name}
              isCollapsed={isCollapsed}
              item={item}
              isActive={pathname === item.path}
              isDisabled={item.authRequired && !isUserLoggedIn}
            />
          ))}
      </nav>

      <div className="p-4 border-t border-gray-200 dark:border-gray-700 mt-auto">
        <div className="flex items-center justify-center mb-4">
          <button
            onClick={() => dispatch(toggleTheme())}
            className="p-3 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          >
            {theme === "light" ? (
              <Moon size={22} className="text-gray-700" />
            ) : (
              <Sun size={22} className="text-yellow-400" />
            )}
          </button>
        </div>
        {isUserLoggedIn ? (
          <div className="text-center">
            <div
              className={`flex items-center ${
                isCollapsed ? "justify-center" : ""
              }`}
            >
              <User className="h-10 w-10 rounded-full bg-indigo-200 dark:bg-indigo-800 p-2" />
              {!isCollapsed && (
                <div className="ml-3 text-left">
                  <p className="text-sm font-semibold">{user?.displayName}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {user?.email}
                  </p>
                </div>
              )}
            </div>
            <button
              onClick={handleLogout}
              className={`w-full flex items-center mt-4 p-3 rounded-lg transition-colors text-red-500 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 ${
                isCollapsed ? "justify-center" : ""
              }`}
            >
              <LogOut className="h-6 w-6" />
              {!isCollapsed && <span className="ml-4">Logout</span>}
            </button>
          </div>
        ) : (
          <div className={`text-center ${isCollapsed ? "hidden" : ""}`}>
            <p className="text-sm mb-2">Welcome, Guest!</p>
            <Link
              href="/login"
              className="w-full block p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="w-full block mt-2 p-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
            >
              Register
            </Link>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={true}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover={false}
        theme={theme}
      />
      {/* Mobile Menu Button */}
      <div className="md:hidden p-4 fixed top-0 left-0 z-50">
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar for Desktop */}
      <div className={`hidden md:block fixed h-full z-40`}>
        <SidebarContent />
      </div>

      {/* Sidebar for Mobile */}
      <div
        className={`fixed inset-0 z-40 transform ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        } transition-transform duration-300 ease-in-out md:hidden`}
      >
        <SidebarContent />
      </div>
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black opacity-50 z-30"
          onClick={() => setMobileMenuOpen(false)}
        ></div>
      )}
    </>
  );
};

export default Sidebar;
