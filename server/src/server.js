import mongoose from 'mongoose';
import app from './app.js';

const { PORT = 5000, MONGODB_URI } = process.env;

if (!MONGODB_URI || !process.env.JWT_SECRET) {
  console.error('MONGODB_URI or JWT_SECRET is missing. Add it to server/.env');
  process.exit(1);
}

try {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
} catch (error) {
  console.error('Could not connect to MongoDB:', error.message);
  process.exit(1);
}
