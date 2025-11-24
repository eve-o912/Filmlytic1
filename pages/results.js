// pages/results.js (or src/pages/results.jsx depending on your setup)
import { useState, useEffect } from 'react';

export default function Results() {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchResults();
  }, []);

  const fetchResults = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/results', {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setResults(data);
    } catch (err) {
      console.error('Error fetching results:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl">Loading results...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-red-600">
          <h2 className="text-2xl font-bold mb-2">Error Loading Results</h2>
          <p>{error}</p>
          <button 
            onClick={fetchResults}
            className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8 text-center">
        TUFA Voting Results
      </h1>

      <div className="mb-4 text-center text-gray-600">
        Total Votes: {results?.totalVotes}
      </div>

      <div className="space-y-8">
        {results?.categories?.map(category => (
          <div key={category.id} className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-2xl font-bold mb-4">{category.name}</h2>
            
            {/* Winner */}
            {category.winner && (
              <div className="mb-4 p-4 bg-yellow-100 border-2 border-yellow-400 rounded">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">🏆</span>
                  <div>
                    <div className="font-bold text-lg">Winner: {category.winner.name}</div>
                    <div className="text-gray-600">{category.winner.votes} votes</div>
                  </div>
                </div>
              </div>
            )}

            {/* All Nominees */}
            <div className="space-y-2">
              {category.nominees.map(nominee => (
                <div 
                  key={nominee.id}
                  className={`p-3 rounded ${
                    nominee.id === category.winner?.id 
                      ? 'bg-yellow-50' 
                      : 'bg-gray-50'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-medium">{nominee.name}</span>
                    <span className="text-gray-600">{nominee.votes} votes</span>
                  </div>
                  <div className="mt-2 bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-500 h-2 rounded-full"
                      style={{ 
                        width: `${(nominee.votes / Math.max(...category.nominees.map(n => n.votes))) * 100}%` 
                      }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 text-center text-sm text-gray-500">
        Last updated: {new Date(results?.lastUpdated).toLocaleString()}
      </div>
    </div>
  );
}