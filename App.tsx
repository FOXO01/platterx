import React, { useState, useRef } from 'react';
import Navbar from './components/Navbar';
import RecipeCard from './components/RecipeCard';
import { Plus, Camera, Lock, Loader2, X } from 'lucide-react';

interface Ingredient {
  name: string;
  quantity: string;
}

interface Recipe {
  id: string;
  name: string;
  ingredients: Ingredient[];
  steps: string[];
}

const DAILY_USAGE_LIMIT = 5;

const App: React.FC = () => {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({ usageCount: 0, level: 1, xp: 0 });
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemQuantity, setNewItemQuantity] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const remainingUses = Math.max(0, DAILY_USAGE_LIMIT - stats.usageCount);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setLoading(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64Data = (reader.result as string).split(',')[1];
        const response = await fetch("/api/gemini", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: "Detect ingredients in: " + base64Data })
        });
        const data = await response.json();
        console.log("AI Response:", data);
        // مثال: نضيف عنصر واحد فقط (يمكنك تعديل حسب الـ API)
        const detectedIngredients: Ingredient[] = [{ name: "Tomato", quantity: "1" }];
        setIngredients(prev => [...prev, ...detectedIngredients]);
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      setError(err.message || "Unknown error");
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const findRecipes = async () => {
    if (ingredients.length === 0 || remainingUses <= 0) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `Generate recipes for: ${ingredients.map(i => i.name).join(", ")}`
        })
      });
      const data = await response.json();
      console.log("Recipes AI:", data);
      const generatedRecipes: Recipe[] = [
        { id: "1", name: "Tomato Salad", ingredients, steps: ["Mix ingredients"] }
      ];
      setRecipes(generatedRecipes);
      setStats(prev => ({ ...prev, usageCount: prev.usageCount + 1 }));
    } catch (err: any) {
      setError(err.message || "Failed to fetch recipes");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-900 text-stone-900 dark:text-stone-100">
      <header className="p-4 border-b border-stone-200 dark:border-stone-800 flex justify-between items-center">
        <h1 className="font-black text-xl">Platter</h1>
        <span>Level {stats.level}</span>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-6">
        {error && (
          <div className="bg-rose-50 dark:bg-rose-900 p-3 rounded-lg flex justify-between items-center">
            <span>{error}</span>
            <button onClick={() => setError(null)}><X /></button>
          </div>
        )}

        <div className="flex gap-4">
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
          <button onClick={() => fileInputRef.current?.click()} className="p-3 bg-white dark:bg-stone-800 rounded-xl shadow">
            <Camera /> Upload
          </button>
          <button onClick={() => setIsAddModalOpen(true)} className="p-3 bg-orange-600 text-white rounded-xl shadow">
            <Plus /> Add Item
          </button>
        </div>

        <div>
          <h2 className="font-bold text-lg">Ingredients ({ingredients.length})</h2>
          <ul className="list-disc pl-5">
            {ingredients.map((ing, idx) => (
              <li key={idx}>{ing.name} - {ing.quantity}</li>
            ))}
          </ul>
        </div>

        <button
          onClick={findRecipes}
          disabled={ingredients.length === 0 || remainingUses <= 0 || loading}
          className={`w-full p-4 rounded-xl font-black text-white ${remainingUses > 0 ? 'bg-orange-600' : 'bg-stone-400'}`}
        >
          {remainingUses > 0 ? "Find Recipes" : "Limit reached"}
        </button>

        {loading && (
          <div className="flex items-center gap-2 mt-4">
            <Loader2 className="animate-spin" /> <span>Loading...</span>
          </div>
        )}

        <div>
          {recipes.map(recipe => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      </main>
      <Navbar currentView="fridge" setView={() => { } } t={undefined} />
    </div>
  );
};

export default App;
