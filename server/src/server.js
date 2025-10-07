const express = require('express');
const cors = require('cors');
require('dotenv').config();

const endpointRoutes = require('./routes/endpoint');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/endpoints', endpointRoutes);


app.get('/hello', (req, res) => {
    res.json({ message: 'Hello back!' });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));