import { Link } from 'react-router-dom';
import bgImage from '../image_splitsync.avif';

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero: full-height section with background image */}
      <section
        className="relative min-h-screen flex flex-col bg-primary-900"
        style={{
          backgroundImage: `url(${bgImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        {/* Dark overlay so text stays readable */}
        <div
          className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-black/70"
          aria-hidden
        />
        <div className="relative z-10 flex flex-col flex-1">
          <header className="flex justify-end p-4 sm:p-6">
            <Link
              to="/login"
              className="text-white/95 hover:text-white font-medium px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-sm transition"
            >
              Log in
            </Link>
          </header>
          <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
            <h1
              className="text-4xl sm:text-5xl md:text-6xl font-bold text-white mb-4 max-w-2xl leading-tight animate-[fadeIn_0.6s_ease-out_0.1s_both]"
            >
              Split expenses
              <br />
              <span className="text-primary-200">the simple way</span>
            </h1>
            <p
              className="text-white/95 text-lg sm:text-xl max-w-md mb-10 animate-[fadeIn_0.6s_ease-out_0.2s_both]"
            >
              Create groups, split bills equally or by amount, percentage & shares — just like Google Pay.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 animate-[fadeIn_0.6s_ease-out_0.3s_both]">
              <Link
                to="/signup"
                className="bg-white text-primary-700 font-semibold px-8 py-3.5 rounded-full shadow-lg hover:shadow-xl hover:scale-[1.02] transition active:scale-[0.98]"
              >
                Get started
              </Link>
              <Link
                to="/login"
                className="text-white font-medium px-8 py-3.5 rounded-full border-2 border-white/80 hover:bg-white/20 backdrop-blur-sm transition"
              >
                Log in
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Optional second section: quick value props */}
      <section className="bg-gray-50 dark:bg-surface-dark py-16 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-8">
            Why SplitSync?
          </h2>
          <div className="grid sm:grid-cols-3 gap-8">
            <div className="p-6 rounded-2xl bg-white dark:bg-gray-800 shadow-card dark:shadow-card-dark border border-gray-100 dark:border-gray-700">
              <span className="text-3xl mb-3 block">👥</span>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Groups</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Add friends by email, split any expense with them.</p>
            </div>
            <div className="p-6 rounded-2xl bg-white dark:bg-gray-800 shadow-card dark:shadow-card-dark border border-gray-100 dark:border-gray-700">
              <span className="text-3xl mb-3 block">⚖️</span>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">4 split types</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Equal, by amount, by percentage, or by shares.</p>
            </div>
            <div className="p-6 rounded-2xl bg-white dark:bg-gray-800 shadow-card dark:shadow-card-dark border border-gray-100 dark:border-gray-700">
              <span className="text-3xl mb-3 block">🧾</span>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Pay & receipt</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Pay with Razorpay, view receipts anytime.</p>
            </div>
          </div>
          <Link
            to="/signup"
            className="inline-block mt-10 text-primary-600 dark:text-primary-400 font-semibold hover:underline"
          >
            Get started free →
          </Link>
        </div>
      </section>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
