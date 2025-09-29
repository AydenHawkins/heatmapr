const express = require('express');
const app = express();
const port = 3000;

app.get('/hello', (req, res) => {
    res.json({ message: 'Hello back!' });
});

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});