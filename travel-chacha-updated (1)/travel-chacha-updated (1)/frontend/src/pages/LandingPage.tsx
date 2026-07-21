import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sparkles, Compass, Map, Users, ArrowRight, Star, Heart, CheckCircle, HelpCircle, Shield, Globe } from "lucide-react";

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [demoDestination, setDemoDestination] = useState("goa");
  const [demoItinerary, setDemoItinerary] = useState({
    day1: "🌅 Afternoon: Arrive in Goa & chill at a hidden beach shack. Sunset: Explore Chapora Fort.",
    day2: "🚲 Morning: Cycle through the Latin Quarter (Fontainhas). Evening: Cruise over Mandovi River.",
    day3: "🌊 Morning: Trek to Dudhsagar Waterfalls. Night: Bonfire & seafood at a quiet South Goa beach."
  });

  const destinations = [
    { id: "goa", name: "Goa", image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=80", tagline: "Sun-kissed beaches & secret shacks", rating: 4.8 },
    { id: "kashmir", name: "Kashmir", image: "https://images.unsplash.com/photo-1566837945700-30057527ade0?auto=format&fit=crop&w=400&q=80", tagline: "Wondrous valleys & houseboats", rating: 4.9 },
    { id: "ladakh", name: "Ladakh", image: "https://images.unsplash.com/photo-1581791538302-03537b9c97bf?auto=format&fit=crop&w=400&q=80", tagline: "Azure salt lakes & stark mountain trails", rating: 4.9 },
    { id: "bali", name: "Bali", image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=400&q=80", tagline: "Rice terraces, surfing, & ancient temples", rating: 4.7 }
  ];

  const handleDemoChange = (destId: string) => {
    setDemoDestination(destId);
    if (destId === "goa") {
      setDemoItinerary({
        day1: "🌅 Afternoon: Arrive in Goa & chill at a hidden beach shack. Sunset: Explore Chapora Fort.",
        day2: "🚲 Morning: Cycle through the Latin Quarter (Fontainhas). Evening: Cruise over Mandovi River.",
        day3: "🌊 Morning: Trek to Dudhsagar Waterfalls. Night: Bonfire & seafood at a quiet South Goa beach."
      });
    } else if (destId === "kashmir") {
      setDemoItinerary({
        day1: "⛵ Afternoon: Relax in a beautifully carved Wooden Shikara boat over peaceful Dal Lake.",
        day2: "🚠 Morning: Gondola ride up Gulmarg for snowboarding. Afternoon: Hot saffron Kahwa tea.",
        day3: "⛰️ Morning: Ride horses across Betaab Valley. Night: Stargazing in a traditional houseboat."
      });
    } else if (destId === "ladakh") {
      setDemoItinerary({
        day1: "🧘 Day 1: Acclimatize in Leh. Visit Leh Palace & witness chanting at Shanti Stupa.",
        day2: "🏍️ Day 2: Ride bikes across Khardung La Pass (highest road) into the Sand Dunes of Nubra Valley.",
        day3: "💎 Day 3: Drive along stark canyons to see the reflecting colors of cobalt Pangong Lake."
      });
    } else if (destId === "bali") {
      setDemoItinerary({
        day1: "🌿 Afternoon: Walk through Tegalalang Rice Terraces in Ubud. Evening: Sacred Monkey Forest tour.",
        day2: "🌋 Morning: Hike Mount Batur for sunrise. Afternoon: Unwind at a jungle infinity pool cafe.",
        day3: "🏄 Morning: Surf lesson at Kuta Beach. Night: Watch Kecak Fire Dance at cliffside Uluwatu."
      });
    }
  };

  return (
    <div className="bg-gray-50/50 min-h-screen">
      {/* Hero Section */}
      <section className="relative pt-24 pb-20 md:pt-32 md:pb-28 overflow-hidden bg-gradient-to-b from-amber-50/40 via-white to-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <div className="inline-flex items-center space-x-1.5 bg-amber-50 border border-amber-200/60 px-3.5 py-1.5 rounded-full text-xs font-semibold text-amber-700 mb-6 shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            <span>Chacha's AI is prepped & active for your next holiday!</span>
          </div>

          <h1 className="font-display font-bold text-4xl sm:text-6xl text-gray-900 tracking-tight leading-[1.1] max-w-4xl mx-auto">
            Plan your complete trip using AI,{" "}
            <span className="bg-gradient-to-r from-amber-500 via-rose-500 to-amber-600 bg-clip-text text-transparent">
              belong anywhere with community.
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-gray-500 max-w-2xl mx-auto leading-relaxed font-sans">
            Travel Chacha is your clever, charming companion that handles your itineraries, budget calculations, checklists, and connects you instantly with verified locals and buddies on the ground Ji.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/planner"
              className="w-full sm:w-auto flex items-center justify-center space-x-2 px-8 py-4 bg-gradient-to-r from-amber-500 to-rose-500 text-white font-medium rounded-2xl shadow-lg shadow-rose-500/10 hover:shadow-rose-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <Sparkles className="h-5 w-5" />
              <span>Start Planning with AI</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/explore"
              className="w-full sm:w-auto flex items-center justify-center space-x-2 px-8 py-4 bg-white border border-gray-200 text-gray-700 font-medium rounded-2xl hover:bg-gray-50 hover:border-gray-300 transition-all"
            >
              <Compass className="h-5 w-5 text-gray-500" />
              <span>Explore Destinations</span>
            </Link>
          </div>

          {/* Social Proof Stats */}
          <div className="mt-16 pt-10 border-t border-gray-200/50 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto text-center">
            <div>
              <p className="font-display font-extrabold text-3xl text-gray-900">4.9★</p>
              <p className="text-xs text-gray-500">AI Accuracy Rating</p>
            </div>
            <div>
              <p className="font-display font-extrabold text-3xl text-gray-900">20k+</p>
              <p className="text-xs text-gray-500">Trips Generated</p>
            </div>
            <div>
              <p className="font-display font-extrabold text-3xl text-gray-900">80%</p>
              <p className="text-xs text-gray-500">Budget Saving Ratio</p>
            </div>
            <div>
              <p className="font-display font-extrabold text-3xl text-gray-900">12k+</p>
              <p className="text-xs text-gray-500">Verified Locals Connected</p>
            </div>
          </div>
        </div>

        {/* Decorative background vectors */}
        <div className="absolute top-1/4 left-5 w-72 h-72 bg-amber-200/10 rounded-full blur-3xl -z-10"></div>
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-rose-200/10 rounded-full blur-3xl -z-10"></div>
      </section>

      {/* Popular Destinations */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center md:text-left md:flex md:justify-between md:items-end mb-12">
            <div>
              <h2 className="font-display font-bold text-3xl text-gray-900">Explore Popular Destinations</h2>
              <p className="mt-2 text-sm text-gray-500">Curated hotspots teeming with AI travel guides and active local boards.</p>
            </div>
            <Link to="/explore" className="inline-flex items-center space-x-1.5 text-sm font-semibold text-rose-500 hover:text-rose-600 mt-4 md:mt-0 group">
              <span>View All Destinations</span>
              <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {destinations.map((dest) => (
              <div key={dest.id} className="group bg-gray-50 border border-gray-100 rounded-3xl overflow-hidden hover:shadow-xl transition-all hover:scale-[1.01]">
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={dest.image}
                    alt={dest.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-xl flex items-center space-x-1 shadow-sm text-xs font-semibold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    <span>{dest.rating}</span>
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="font-display font-bold text-lg text-gray-900">{dest.name}</h3>
                  <p className="mt-1 text-xs text-gray-500 leading-relaxed">{dest.tagline}</p>
                  <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                    <Link
                      to={`/explore?dest=${dest.id}`}
                      className="text-xs font-semibold text-gray-700 hover:text-amber-500 transition-colors"
                    >
                      Guide Details
                    </Link>
                    <Link
                      to="/planner"
                      className="text-xs font-bold text-rose-500 hover:text-rose-600 flex items-center space-x-1"
                    >
                      <span>Plan Trip</span>
                      <Sparkles className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive AI Demo */}
      <section className="py-20 bg-gray-900 text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Context/Tabs */}
            <div className="space-y-6">
              <div className="inline-flex items-center space-x-1.5 bg-amber-500/10 border border-amber-500/20 px-3.5 py-1.5 rounded-full text-xs font-semibold text-amber-400">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Travel Chacha Live Planner Demo</span>
              </div>
              <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight leading-tight">
                Watch Chacha create a perfect itinerary in 2 seconds flat.
              </h2>
              <p className="text-sm text-gray-400 leading-relaxed font-sans">
                Select a destination below and watch how Travel Chacha builds personalized routes, budget outlines, and schedules instantly. Try clicking different places Ji:
              </p>

              <div className="flex flex-wrap gap-2.5 pt-2">
                {destinations.map((dest) => (
                  <button
                    key={dest.id}
                    onClick={() => handleDemoChange(dest.id)}
                    className={`px-4 py-2.5 rounded-xl font-display font-semibold text-xs transition-all ${
                      demoDestination === dest.id
                        ? "bg-amber-500 text-white shadow-lg shadow-amber-500/10"
                        : "bg-gray-800 text-gray-400 hover:bg-gray-750"
                    }`}
                  >
                    {dest.name}
                  </button>
                ))}
              </div>

              <div className="pt-4">
                <Link
                  to="/planner"
                  className="inline-flex items-center space-x-2 text-sm font-bold text-amber-400 hover:text-amber-300 group"
                >
                  <span>Build your own personal itinerary</span>
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>

            {/* Simulated Mobile/Device Frame */}
            <div className="relative">
              <div className="glass-panel-dark rounded-3xl p-6 border border-white/10 max-w-md mx-auto shadow-2xl relative">
                <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-4">
                  <div className="flex items-center space-x-2">
                    <div className="bg-amber-500 p-1.5 rounded-lg text-white">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold font-display">Travel Chacha AI v3.5</h4>
                      <p className="text-[9px] text-green-400 flex items-center">
                        <span className="h-1 w-1 bg-green-400 rounded-full mr-1"></span>
                        Active response model
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full text-gray-400 font-mono">200ms latency</span>
                </div>

                <div className="space-y-4">
                  <div>
                    <span className="text-[9px] text-amber-400 font-bold uppercase tracking-widest font-mono">Destination Choice</span>
                    <p className="text-base font-bold text-white capitalize">{demoDestination}</p>
                  </div>

                  <div className="space-y-2.5">
                    <span className="text-[9px] text-gray-400 font-bold uppercase tracking-widest font-mono">Suggested Itinerary Schedule</span>
                    <div className="bg-gray-850 rounded-xl p-3 border border-white/5 space-y-3">
                      <div className="text-xs leading-relaxed">
                        <span className="text-[10px] bg-amber-500/15 text-amber-400 font-bold px-1.5 py-0.5 rounded mr-1.5 font-mono">DAY 1</span>
                        <span className="text-gray-200 text-xs font-sans">{demoItinerary.day1}</span>
                      </div>
                      <div className="text-xs leading-relaxed border-t border-white/5 pt-3">
                        <span className="text-[10px] bg-rose-500/15 text-rose-400 font-bold px-1.5 py-0.5 rounded mr-1.5 font-mono">DAY 2</span>
                        <span className="text-gray-200 text-xs font-sans">{demoItinerary.day2}</span>
                      </div>
                      <div className="text-xs leading-relaxed border-t border-white/5 pt-3">
                        <span className="text-[10px] bg-amber-500/15 text-amber-400 font-bold px-1.5 py-0.5 rounded mr-1.5 font-mono">DAY 3</span>
                        <span className="text-gray-200 text-xs font-sans">{demoItinerary.day3}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="font-display font-bold text-3xl text-gray-900">Why travelers plan with Travel Chacha</h2>
            <p className="mt-3 text-sm text-gray-500 leading-relaxed font-sans">
              Travel Chacha isn't just about bookings. It's a master companion built around smart AI logic and authentic social travel.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 bg-amber-50/30 rounded-3xl border border-amber-100/50">
              <div className="bg-amber-100 p-3 rounded-2xl inline-block text-amber-600 mb-4">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-gray-900">Adaptive AI Trip Planner</h3>
              <p className="mt-2 text-xs text-gray-500 leading-relaxed font-sans">
                Tell Chacha your group size, budget limits, dates, and interests. Get a complete packing list, hotel estimates, and local meal spots formatted in seconds.
              </p>
            </div>

            <div className="p-6 bg-rose-50/30 rounded-3xl border border-rose-100/50">
              <div className="bg-rose-100 p-3 rounded-2xl inline-block text-rose-600 mb-4">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-gray-900">Destination Community boards</h3>
              <p className="mt-2 text-xs text-gray-500 leading-relaxed font-sans">
                Every place has a forum where travelers and locals exchange actual warnings, maps, and hidden gems. Share stories and bookmark tips on-the-go.
              </p>
            </div>

            <div className="p-6 bg-amber-50/30 rounded-3xl border border-amber-100/50">
              <div className="bg-amber-100 p-3 rounded-2xl inline-block text-amber-600 mb-4">
                <Map className="h-6 w-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-gray-900">Interactive Budget & Checklist</h3>
              <p className="mt-2 text-xs text-gray-500 leading-relaxed font-sans">
                Log travel expenses, categorize budgets into hotels or food, checklist your items, and coordinate travel dates with companions seamlessly Ji.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Community Preview section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="font-display font-bold text-3xl text-gray-900">Connect with Locals & Buddies</h2>
            <p className="mt-2 text-sm text-gray-500 leading-relaxed font-sans">
              Meet travelers heading to the same destinations or verified locals eager to reveal real street food secrets.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Buddy Card 1 */}
            <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm flex space-x-4 items-start">
              <img
                src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=100&q=80"
                alt="Jenny Lin"
                className="w-16 h-16 rounded-full object-cover border"
              />
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <h4 className="font-display font-bold text-sm text-gray-900">Jenny Lin</h4>
                  <span className="text-[9px] bg-rose-50 text-rose-500 font-bold px-2 py-0.5 rounded-full">Traveler</span>
                </div>
                <p className="text-[11px] text-gray-400 font-medium">Anjuna, Goa • Active Nov 10-18</p>
                <p className="text-xs text-gray-500 italic">"Hey! Looking for buddies to rent scooters and explore Cola Lagoon in South Goa. Let's explore together!"</p>
                <div className="flex gap-1.5 pt-2">
                  <span className="text-[9px] bg-gray-50 border px-2 py-0.5 rounded text-gray-500">Seafood</span>
                  <span className="text-[9px] bg-gray-50 border px-2 py-0.5 rounded text-gray-500">Scooters</span>
                </div>
              </div>
            </div>

            {/* Buddy Card 2 */}
            <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm flex space-x-4 items-start">
              <img
                src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80"
                alt="Savio"
                className="w-16 h-16 rounded-full object-cover border"
              />
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <h4 className="font-display font-bold text-sm text-gray-900">Savio Fernandes</h4>
                  <span className="text-[9px] bg-amber-50 text-amber-600 font-bold px-2 py-0.5 rounded-full">Verified Local</span>
                </div>
                <p className="text-[11px] text-gray-400 font-medium">Panaji, Goa • Surf Instructor</p>
                <p className="text-xs text-gray-500 italic">"I teach surfing in North Goa and know all secret seafood spots that shacks don't list on Google."</p>
                <div className="flex gap-1.5 pt-2">
                  <span className="text-[9px] bg-gray-50 border px-2 py-0.5 rounded text-gray-500">Surfing</span>
                  <span className="text-[9px] bg-gray-50 border px-2 py-0.5 rounded text-gray-500">Hidden Gems</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display font-bold text-3xl text-gray-900 mb-12">Loved by thousands of explorers</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 rounded-3xl bg-gray-50 border border-gray-100 text-left space-y-3">
              <div className="flex text-amber-500 space-x-0.5">
                <Star className="h-4 w-4 fill-amber-500" />
                <Star className="h-4 w-4 fill-amber-500" />
                <Star className="h-4 w-4 fill-amber-500" />
                <Star className="h-4 w-4 fill-amber-500" />
                <Star className="h-4 w-4 fill-amber-500" />
              </div>
              <p className="text-xs text-gray-600 italic">"Chacha's trip planner is insane! We planned a Goa tour for 5 friends in under 2 minutes, and the budget matched our actual expense down to ₹500!"</p>
              <div>
                <p className="text-xs font-bold text-gray-900">Akash Sen</p>
                <p className="text-[10px] text-gray-500">Kolkata, India</p>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-gray-50 border border-gray-100 text-left space-y-3">
              <div className="flex text-amber-500 space-x-0.5">
                <Star className="h-4 w-4 fill-amber-500" />
                <Star className="h-4 w-4 fill-amber-500" />
                <Star className="h-4 w-4 fill-amber-500" />
                <Star className="h-4 w-4 fill-amber-500" />
                <Star className="h-4 w-4 fill-amber-500" />
              </div>
              <p className="text-xs text-gray-600 italic">"I used Travel Chacha to connect with locals in Srinagar. Savio pointed us to a quiet houseboat that saved us ₹3,000 per night."</p>
              <div>
                <p className="text-xs font-bold text-gray-900">Pooja Nair</p>
                <p className="text-[10px] text-gray-500">Bangalore, India</p>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-gray-50 border border-gray-100 text-left space-y-3">
              <div className="flex text-amber-500 space-x-0.5">
                <Star className="h-4 w-4 fill-amber-500" />
                <Star className="h-4 w-4 fill-amber-500" />
                <Star className="h-4 w-4 fill-amber-500" />
                <Star className="h-4 w-4 fill-amber-500" />
                <Star className="h-4 w-4 fill-amber-500" />
              </div>
              <p className="text-xs text-gray-600 italic">"Chacha's advice on acclimatizing in Leh saved our Ladakh bike trip. The packing list was so comprehensive!"</p>
              <div>
                <p className="text-xs font-bold text-gray-900">Dr. Rohit Mehta</p>
                <p className="text-[10px] text-gray-500">Mumbai, India</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="font-display font-bold text-3xl text-gray-900 text-center mb-10">Frequently Asked Questions</h2>
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <h4 className="font-display font-bold text-sm text-gray-900 flex items-center space-x-2">
                <span>How accurate is Travel Chacha's AI budget planner?</span>
              </h4>
              <p className="mt-2 text-xs text-gray-500 leading-relaxed font-sans">
                Highly accurate Ji! The AI calculations use dynamic seasonal price averages for hostiles, hotels, scooters, and state permits. We always suggest keeping a 10% emergency reserve in our generated charts.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <h4 className="font-display font-bold text-sm text-gray-900 flex items-center space-x-2">
                <span>Who are the 'Verified Locals' in the community boards?</span>
              </h4>
              <p className="mt-2 text-xs text-gray-500 leading-relaxed font-sans">
                Verified Locals are certified residents, registered tour operators, and surf instructors vetted by the Travel Chacha quality team to ensure zero-scam recommendation guidelines.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <h4 className="font-display font-bold text-sm text-gray-900 flex items-center space-x-2">
                <span>Can I export my generated itineraries?</span>
              </h4>
              <p className="mt-2 text-xs text-gray-500 leading-relaxed font-sans">
                Yes, absolutely! You can bookmark trips, save packing checklists, duplicate itineraries, or edit individual daily schedules dynamically within your user dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-gradient-to-tr from-amber-500 to-rose-500 text-white text-center relative overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 relative z-10 space-y-6">
          <h2 className="font-display font-bold text-3xl sm:text-5xl leading-tight">
            Stop dreaming about adventure. Let's plan it.
          </h2>
          <p className="text-sm text-amber-100 max-w-xl mx-auto font-sans leading-relaxed">
            Create an account in seconds to generate custom schedules, log local currencies, and contact travel buddies.
          </p>
          <div className="pt-4">
            <Link
              to="/signup"
              className="inline-flex items-center space-x-2 bg-white text-amber-600 hover:bg-amber-50 px-8 py-4 rounded-2xl text-sm font-bold shadow-lg transition-transform hover:scale-105 active:scale-95"
            >
              <span>Get Started Free Ji</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
export default LandingPage;
