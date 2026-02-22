import React from 'react';
import { Link } from 'react-router-dom';
import '../assets/styles.css';

export default function Landing() {
    return (
        <>
            {/* Navigation */}
            <nav className="bg-white shadow-lg fixed w-full top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center">
                            <div className="flex-shrink-0">
                                <h1 className="text-2xl font-bold text-primary">TradeMentor</h1>
                            </div>
                        </div>
                        <div className="flex items-center space-x-4">
                            <a href="#features" className="text-gray-700 hover:text-primary transition-colors">Features</a>
                            <a href="#how-it-works" className="text-gray-700 hover:text-primary transition-colors">How It Works</a>
                            <a href="#pricing" className="text-gray-700 hover:text-primary transition-colors">Pricing</a>
                            <a href="/login" className="text-primary hover:text-blue-600 transition-colors">Login</a>
                            <a href="/register" className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-secondary transition-colors">Register</a>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="pt-20 pb-16 bg-gradient-to-br from-blue-50 to-indigo-100">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center">
                        <h1 className="text-5xl font-bold text-gray-900 mb-6">
                            Master Trading with{' '}
                            <span className="text-[#1a202c]">AI-Powered</span>{' '}
                            Paper Trading
                        </h1>
                        <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
                            Practice trading risk-free with real market data and get intelligent insights from our AI assistant.
                            Perfect your strategies before investing real money.
                        </p>
                        <div className="flex justify-center space-x-4">
                            <Link to="/register" className="bg-[#1a202c] text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-[#2d3748] transition-all transform hover:scale-105">
                                Start Trading Free
                            </Link>
                            <a href="#demo" className="border-2 border-[#1a202c] text-[#1a202c] px-8 py-3 rounded-lg text-lg font-semibold hover:bg-[#1a202c] hover:text-white transition-all">
                                Watch Demo
                            </a>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section id="features" className="py-16 bg-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-12">
                        <h2 className="text-4xl font-bold text-gray-900 mb-4">Powerful Features</h2>
                        <p className="text-xl text-gray-600">Everything you need to become a better trader</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="text-center p-6 rounded-lg hover:shadow-lg transition-shadow">
                            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <svg className="w-8 h-8 text-[#1a202c]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
                                </svg>
                            </div>
                            <h3 className="text-xl font-semibold mb-2">AI-Powered Analysis</h3>
                            <p className="text-gray-600">Get intelligent market insights and trading recommendations powered by advanced AI algorithms.</p>
                        </div>
                        <div className="text-center p-6 rounded-lg hover:shadow-lg transition-shadow">
                            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <svg className="w-8 h-8 text-[#38a169]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"></path>
                                </svg>
                            </div>
                            <h3 className="text-xl font-semibold mb-2">Real Market Data</h3>
                            <p className="text-gray-600">Practice with live market data from major exchanges. No risk, real experience.</p>
                        </div>
                        <div className="text-center p-6 rounded-lg hover:shadow-lg transition-shadow">
                            <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
                                </svg>
                            </div>
                            <h3 className="text-xl font-semibold mb-2">Portfolio Analytics</h3>
                            <p className="text-gray-600">Track your performance with detailed analytics and insights to improve your trading strategy.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* How It Works Section */}
            <section id="how-it-works" className="py-16 bg-gray-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-12">
                        <h2 className="text-4xl font-bold text-gray-900 mb-4">How It Works</h2>
                        <p className="text-xl text-gray-600">Start trading in 3 simple steps</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="text-center">
                            <div className="w-12 h-12 bg-[#1a202c] text-white rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">1</div>
                            <h3 className="text-xl font-semibold mb-2">Sign Up Free</h3>
                            <p className="text-gray-600">Create your account and get started with virtual money to practice trading.</p>
                        </div>
                        <div className="text-center">
                            <div className="w-12 h-12 bg-[#1a202c] text-white rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">2</div>
                            <h3 className="text-xl font-semibold mb-2">Learn & Practice</h3>
                            <p className="text-gray-600">Use our AI assistant to understand market trends and practice your trading strategies.</p>
                        </div>
                        <div className="text-center">
                            <div className="w-12 h-12 bg-[#1a202c] text-white rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">3</div>
                            <h3 className="text-xl font-semibold mb-2">Master Trading</h3>
                            <p className="text-gray-600">Analyze your performance and refine your strategies before investing real money.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-16 bg-[#1a202c] text-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <h2 className="text-4xl font-bold mb-4">Ready to Start Your Trading Journey?</h2>
                    <p className="text-xl mb-8">Join thousands of traders who are improving their skills with AI Trade Simulator</p>
                    <Link to="/register" className="bg-white text-[#1a202c] px-8 py-3 rounded-lg text-lg font-semibold hover:bg-gray-100 transition-colors inline-block">
                        Get Started for Free
                    </Link>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-gray-800 text-white py-8">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                        <div>
                            <h3 className="text-lg font-semibold mb-4">AI Trade Sim</h3>
                            <p className="text-gray-400">The ultimate paper trading platform with AI-powered insights.</p>
                        </div>
                        <div>
                            <h4 className="text-lg font-semibold mb-4">Product</h4>
                            <ul className="space-y-2 text-gray-400">
                                <li><a href="#features" className="hover:text-white">Features</a></li>
                                <li><a href="#pricing" className="hover:text-white">Pricing</a></li>
                                <li><a href="#" className="hover:text-white">API</a></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-lg font-semibold mb-4">Support</h4>
                            <ul className="space-y-2 text-gray-400">
                                <li><a href="#" className="hover:text-white">Help Center</a></li>
                                <li><a href="#" className="hover:text-white">Contact</a></li>
                                <li><a href="#" className="hover:text-white">Status</a></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-lg font-semibold mb-4">Company</h4>
                            <ul className="space-y-2 text-gray-400">
                                <li><a href="#" className="hover:text-white">About</a></li>
                                <li><a href="#" className="hover:text-white">Blog</a></li>
                                <li><a href="#" className="hover:text-white">Careers</a></li>
                            </ul>
                        </div>
                    </div>
                    <div className="border-t border-gray-700 mt-8 pt-8 text-center text-gray-400">
                        <p>&copy; 2024 AI Trade Simulator. All rights reserved.</p>
                    </div>
                </div>
            </footer>
        </>
    );
}
