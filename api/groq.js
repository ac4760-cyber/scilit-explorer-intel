export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.status(405).json({ error: 'Method not allowed' });
        return;
    }

    let apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
        res.status(500).json({ error: 'GROQ_API_KEY not configured on server' });
        return;
    }

    try {
        let body = req.body;

        let response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + apiKey
            },
            body: JSON.stringify(body)
        });

        let data = await response.json();

        if (!response.ok) {
            res.status(response.status).json(data);
            return;
        }

        res.status(200).json(data);
    } catch (err) {
        res.status(500).json({ error: 'Proxy error: ' + err.message });
    }
}
