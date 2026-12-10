import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

function Home() {
  const { user, loading, logout } = useAuth();

  async function handleLogout() {
    try {
      await logout();
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
      <section className="w-full max-w-md rounded-lg bg-white p-8 text-center shadow">
        {loading ? (
          <p>Loading...</p>
        ) : user ? (
          <div className="space-y-4">
            <h1 className="text-2xl font-semibold">Welcome, {user.name}</h1>
            <p>{user.email}</p>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
            >
              Logout
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p>You are not logged in</p>
            <div className="flex justify-center gap-4">
              <Link to="/login" className="text-blue-600 hover:underline">
                Login
              </Link>
              <Link to="/register" className="text-blue-600 hover:underline">
                Register
              </Link>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default Home;
