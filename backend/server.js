import app from './src/app.js';

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Manufacturing ERP Backend API Server Started`);
  console.log(`Server listening on port ${PORT}`);
  console.log(`Health Check: http://localhost:${PORT}/api/health`);

});
