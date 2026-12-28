require('dotenv').config({ quiet: true });
const app = require('./app');
const PORT = process.env.PORT || 5001;

app.listen(PORT, (error) => {
  if (error) {
    throw error;
  }
  console.log(`TaskFlow backend running on http://localhost:${PORT}`);
});