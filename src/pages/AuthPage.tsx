import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithPopup, GoogleAuthProvider, GithubAuthProvider } from 'firebase/auth';
import { auth } from '../config/firebase';
import { SectionBackground } from '../components/SectionBackground';
import { Github, Mail, Server } from 'lucide-react';
import { useAuthState } from 'react-firebase-hooks/auth';

export function AuthPage() {
  const navigate = useNavigate();
  const [user, loading] = useAuthState(auth);
  const [error, setError] = React.useState<string | null>(null);

  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  const handleGoogleSignIn = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      setError('Failed to sign in with Google');
    }
  };

  const handleGithubSignIn = async () => {
    try {
      const provider = new GithubAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      setError('Failed to sign in with GitHub');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-950 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative">
      <SectionBackground />
      <div className="max-w-md w-full space-y-8 relative z-10">
        <div className="text-center">
          <div className="flex justify-center mb-6">
            <Server className="h-12 w-12 text-blue-500" />
          </div>
          <h2 className="text-4xl font-bold text-white mb-2">Welcome to Hostonic</h2>
          <p className="text-gray-400">Sign in to access your hosting dashboard</p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-4 rounded-lg text-center">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <button
            onClick={handleGoogleSignIn}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-gray-700 rounded-lg bg-gray-800/40 backdrop-blur-sm text-white hover:bg-gray-800 transition-all duration-200"
          >
            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
            Continue with Google
          </button>

          <button
            onClick={handleGithubSignIn}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-gray-700 rounded-lg bg-gray-800/40 backdrop-blur-sm text-white hover:bg-gray-800 transition-all duration-200"
          >
            <Github className="w-5 h-5" />
            Continue with GitHub
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-700"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-gray-900 text-gray-400">Or</span>
            </div>
          </div>

          <button
            onClick={() => navigate('/contact')}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-gray-700 rounded-lg bg-gray-800/40 backdrop-blur-sm text-white hover:bg-gray-800 transition-all duration-200"
          >
            <Mail className="w-5 h-5" />
            Contact Support
          </button>
        </div>

        <p className="text-center text-gray-400 text-sm mt-8">
          By continuing, you agree to Hostonic's Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}