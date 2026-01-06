const express = require("express");
const XLSX = require("xlsx");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Load data from Excel file
let studentsData = [];

function loadData() {
  try {
    console.log('Loading data from Excel file...');
    const workbook = XLSX.readFile("campus_pulse_feature_engineered_final.xls");
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    studentsData = XLSX.utils.sheet_to_json(sheet);
    console.log(`✓ Loaded ${studentsData.length} student records`);
    
    // Store in app for routes to access
    app.set('studentsData', studentsData);
  } catch (error) {
    console.error('Error loading data:', error.message);
    process.exit(1);
  }
}

// Load data on startup
loadData();

// Initialize reviews file
function initializeReviewsFile() {
  const reviewsPath = path.join(__dirname, 'reviews.xls');
  
  if (!fs.existsSync(reviewsPath)) {
    console.log('Creating reviews.xls file...');
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet([]);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Reviews');
    XLSX.writeFile(workbook, reviewsPath);
    console.log('✓ Reviews file created');
  } else {
    console.log('✓ Reviews file already exists');
  }
}

// Initialize reviews file on startup
initializeReviewsFile();

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    dataLoaded: studentsData.length > 0,
    recordCount: studentsData.length,
    timestamp: new Date().toISOString()
  });
});

// Legacy endpoint for backward compatibility
app.get("/api/data", (req, res) => {
  res.json({
    success: true,
    data: studentsData,
    count: studentsData.length
  });
});

// Mount API routes
app.use('/api', apiRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════╗
║   Campus Facility Feedback Dashboard API      ║
║   Server running on port ${PORT}                 ║
║   http://localhost:${PORT}                       ║
╚════════════════════════════════════════════════╝

Available endpoints:
  GET  /health                    - Health check
  GET  /api/data                  - All student data
  GET  /api/overview              - Overall statistics
  GET  /api/facilities/:facility  - Facility analytics
  GET  /api/departments           - List departments
  GET  /api/departments/:dept     - Department analytics
  GET  /api/students              - Filtered students
  GET  /api/students/:id          - Student details
  GET  /api/risk-analysis         - Risk assessment
  GET  /api/trends                - Satisfaction trends
  `);
});
