const express = require('express');
const router = express.Router();
const Analytics = require('../utils/analytics');
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

let studentsData = [];

// Middleware to set students data
router.use((req, res, next) => {
  studentsData = req.app.get('studentsData') || [];
  next();
});

/**
 * GET /api/overview
 * Get overall campus statistics
 */
router.get('/overview', (req, res) => {
  try {
    const stats = Analytics.getOverallStats(studentsData);
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/facilities/:facility
 * Get facility-specific analytics
 */
router.get('/facilities/:facility', (req, res) => {
  try {
    const { facility } = req.params;
    const validFacilities = ['library', 'cafeteria', 'classroom', 'sports', 'hostel'];
    
    if (!validFacilities.includes(facility)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid facility name'
      });
    }

    const analytics = Analytics.getFacilityAnalytics(studentsData, facility);
    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/departments/:dept
 * Get department-wise analytics
 */
router.get('/departments/:dept', (req, res) => {
  try {
    const { dept } = req.params;
    const analytics = Analytics.getDepartmentAnalytics(studentsData, dept);
    
    if (!analytics) {
      return res.status(404).json({
        success: false,
        error: 'Department not found'
      });
    }

    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/departments
 * Get list of all departments
 */
router.get('/departments', (req, res) => {
  try {
    const departments = [...new Set(studentsData.map(s => s.major))].sort();
    res.json({
      success: true,
      data: departments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/students/:id
 * Get individual student details
 */
router.get('/students/:id', (req, res) => {
  try {
    const { id } = req.params;
    const student = studentsData.find(s => s.student_id === id);
    
    if (!student) {
      return res.status(404).json({
        success: false,
        error: 'Student not found'
      });
    }

    res.json({
      success: true,
      data: student
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/students
 * Get filtered list of students
 */
router.get('/students', (req, res) => {
  try {
    const filters = {
      department: req.query.department,
      year: req.query.year,
      riskLevel: req.query.riskLevel,
      needsImprovement: req.query.needsImprovement === 'true',
      minSatisfaction: req.query.minSatisfaction ? parseInt(req.query.minSatisfaction) : undefined,
      maxSatisfaction: req.query.maxSatisfaction ? parseInt(req.query.maxSatisfaction) : undefined
    };

    const filtered = Analytics.filterStudents(studentsData, filters);
    
    res.json({
      success: true,
      data: filtered,
      count: filtered.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/risk-analysis
 * Get risk assessment data
 */
router.get('/risk-analysis', (req, res) => {
  try {
    const riskData = Analytics.getRiskAnalysis(studentsData);
    res.json({
      success: true,
      data: riskData
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/trends
 * Get satisfaction trends
 */
router.get('/trends', (req, res) => {
  try {
    const trends = Analytics.getTrends(studentsData);
    res.json({
      success: true,
      data: trends
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/reviews
 * Submit a new review/feedback
 */
router.post('/reviews', (req, res) => {
  try {
    const { name, rating, feedback } = req.body;

    // Validation
    if (!name || !rating || !feedback) {
      return res.status(400).json({
        success: false,
        error: 'Name, rating, and feedback are required'
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        error: 'Rating must be between 1 and 5'
      });
    }

    const reviewsPath = path.join(__dirname, '..', 'reviews.xls');
    
    // Read existing reviews
    let reviews = [];
    if (fs.existsSync(reviewsPath)) {
      const workbook = XLSX.readFile(reviewsPath);
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      reviews = XLSX.utils.sheet_to_json(sheet);
    }

    // Add new review
    const newReview = {
      id: reviews.length + 1,
      name,
      rating: parseInt(rating),
      feedback,
      timestamp: new Date().toISOString()
    };

    reviews.push(newReview);

    // Write back to Excel
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(reviews);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Reviews');
    XLSX.writeFile(workbook, reviewsPath);

    res.json({
      success: true,
      message: 'Review submitted successfully',
      data: newReview
    });
  } catch (error) {
    console.error('Error submitting review:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/reviews
 * Get all reviews
 */
router.get('/reviews', (req, res) => {
  try {
    const reviewsPath = path.join(__dirname, '..', 'reviews.xls');
    
    if (!fs.existsSync(reviewsPath)) {
      return res.json({
        success: true,
        data: []
      });
    }

    const workbook = XLSX.readFile(reviewsPath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const reviews = XLSX.utils.sheet_to_json(sheet);

    // Sort by timestamp descending (most recent first)
    reviews.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.json({
      success: true,
      data: reviews,
      count: reviews.length
    });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
