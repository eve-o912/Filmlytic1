// api/results.js
import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  // Set proper headers to avoid 406 errors
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');

  // Handle OPTIONS request for CORS
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Only allow GET requests
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Initialize Supabase client
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

    // Fetch votes with category and nominee information
    const { data: votes, error: votesError } = await supabase
      .from('votes')
      .select(`
        id,
        category_id,
        nominee_id,
        categories (
          id,
          name
        ),
        nominees (
          id,
          name
        )
      `);

    if (votesError) throw votesError;

    // Group votes by category
    const categoryMap = new Map();

    votes.forEach(vote => {
      const categoryId = vote.category_id;
      
      if (!categoryMap.has(categoryId)) {
        categoryMap.set(categoryId, {
          id: categoryId,
          name: vote.categories.name,
          nominees: new Map()
        });
      }

      const category = categoryMap.get(categoryId);
      const nomineeId = vote.nominee_id;

      if (!category.nominees.has(nomineeId)) {
        category.nominees.set(nomineeId, {
          id: nomineeId,
          name: vote.nominees.name,
          votes: 0
        });
      }

      category.nominees.get(nomineeId).votes++;
    });

    // Format results
    const results = {
      categories: Array.from(categoryMap.values()).map(category => {
        const nominees = Array.from(category.nominees.values())
          .sort((a, b) => b.votes - a.votes);

        return {
          id: category.id,
          name: category.name,
          nominees: nominees,
          winner: nominees.length > 0 ? nominees[0] : null
        };
      }),
      totalVotes: votes.length,
      lastUpdated: new Date().toISOString()
    };

    return res.status(200).json(results);

  } catch (error) {
    console.error('Error fetching results:', error);
    return res.status(500).json({ 
      error: 'Failed to fetch results',
      message: error.message 
    });
  }
}