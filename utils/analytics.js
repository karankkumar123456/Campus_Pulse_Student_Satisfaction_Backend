/**
 * Analytics utilities for campus facility feedback data
 */

class Analytics {
  /**
   * Calculate overall statistics from student data
   */
  static getOverallStats(students) {
    const totalStudents = students.length;
    
    // Calculate average satisfaction by facility
    const facilities = ['library', 'cafeteria', 'classroom', 'sports', 'hostel'];
    const facilityAverages = {};
    
    facilities.forEach(facility => {
      const overallKey = `overall_${facility}`;
      const sum = students.reduce((acc, student) => acc + (student[overallKey] || 0), 0);
      facilityAverages[facility] = (sum / totalStudents).toFixed(2);
    });

    // Calculate campus satisfaction
    const campusSatisfactionSum = students.reduce((acc, s) => acc + (s.overall_campus_satisfaction || 0), 0);
    const avgCampusSatisfaction = (campusSatisfactionSum / totalStudents).toFixed(2);

    // Count satisfaction levels
    const satisfactionLevels = {
      high: students.filter(s => s.campus_satisfaction_level === 'High').length,
      medium: students.filter(s => s.campus_satisfaction_level === 'Medium').length,
      low: students.filter(s => s.campus_satisfaction_level === 'Low').length
    };

    // Count students needing improvement
    const needsImprovement = students.filter(s => s.needs_improvement === 'True').length;

    // Risk distribution
    const riskDistribution = {
      low: students.filter(s => s.department_risk === 'Low Risk').length,
      moderate: students.filter(s => s.department_risk === 'Moderate Risk').length,
      high: students.filter(s => s.department_risk === 'High Risk').length
    };

    return {
      totalStudents,
      avgCampusSatisfaction,
      facilityAverages,
      satisfactionLevels,
      needsImprovement,
      improvementPercentage: ((needsImprovement / totalStudents) * 100).toFixed(1),
      riskDistribution
    };
  }

  /**
   * Get facility-specific analytics
   */
  static getFacilityAnalytics(students, facility) {
    const facilityMetrics = {
      library: ['lib_books', 'lib_environment', 'lib_digital', 'lib_seating', 'lib_staff'],
      cafeteria: ['caf_food_quality', 'caf_cleanliness', 'caf_service_speed', 'caf_price_affordability', 'caf_seating'],
      classroom: ['class_seating', 'class_cleanliness', 'class_av', 'class_ventilation', 'class_internet'],
      sports: ['sport_equipment', 'sport_maintenance', 'sport_trainer', 'sport_safety', 'sport_timings'],
      hostel: ['hostel_room_clean', 'hostel_food', 'hostel_security', 'hostel_utilities', 'hostel_maintenance']
    };

    const metrics = facilityMetrics[facility];
    if (!metrics) return null;

    const totalStudents = students.length;
    const overallKey = `overall_${facility}`;
    const satisfactionKey = `${facility}_satisfaction_level`;

    // Calculate metric averages
    const metricAverages = {};
    metrics.forEach(metric => {
      const sum = students.reduce((acc, s) => acc + (s[metric] || 0), 0);
      metricAverages[metric] = (sum / totalStudents).toFixed(2);
    });

    // Overall facility rating
    const overallSum = students.reduce((acc, s) => acc + (s[overallKey] || 0), 0);
    const overallAverage = (overallSum / totalStudents).toFixed(2);

    // Satisfaction distribution
    const satisfactionDistribution = {
      high: students.filter(s => s[satisfactionKey] === 'High').length,
      medium: students.filter(s => s[satisfactionKey] === 'Medium').length,
      low: students.filter(s => s[satisfactionKey] === 'Low').length
    };

    // Rating distribution (1-5)
    const ratingDistribution = [1, 2, 3, 4, 5].map(rating => ({
      rating,
      count: students.filter(s => s[overallKey] === rating).length
    }));

    // Department-wise breakdown
    const departments = [...new Set(students.map(s => s.major))];
    const departmentBreakdown = departments.map(dept => {
      const deptStudents = students.filter(s => s.major === dept);
      const deptSum = deptStudents.reduce((acc, s) => acc + (s[overallKey] || 0), 0);
      return {
        department: dept,
        average: (deptSum / deptStudents.length).toFixed(2),
        count: deptStudents.length
      };
    });

    return {
      facility,
      overallAverage,
      metricAverages,
      satisfactionDistribution,
      ratingDistribution,
      departmentBreakdown,
      totalResponses: totalStudents
    };
  }

  /**
   * Get department-wise analytics
   */
  static getDepartmentAnalytics(students, department) {
    const deptStudents = students.filter(s => s.major === department);
    if (deptStudents.length === 0) return null;

    const facilities = ['library', 'cafeteria', 'classroom', 'sports', 'hostel'];
    const facilityRatings = {};

    facilities.forEach(facility => {
      const overallKey = `overall_${facility}`;
      const sum = deptStudents.reduce((acc, s) => acc + (s[overallKey] || 0), 0);
      facilityRatings[facility] = (sum / deptStudents.length).toFixed(2);
    });

    // Year-wise distribution
    const yearDistribution = {};
    deptStudents.forEach(s => {
      const year = s.academic_year;
      if (!yearDistribution[year]) {
        yearDistribution[year] = { count: 0, avgSatisfaction: 0 };
      }
      yearDistribution[year].count++;
      yearDistribution[year].avgSatisfaction += s.overall_campus_satisfaction;
    });

    Object.keys(yearDistribution).forEach(year => {
      yearDistribution[year].avgSatisfaction = 
        (yearDistribution[year].avgSatisfaction / yearDistribution[year].count).toFixed(2);
    });

    // Risk assessment
    const riskCounts = {
      low: deptStudents.filter(s => s.department_risk === 'Low Risk').length,
      moderate: deptStudents.filter(s => s.department_risk === 'Moderate Risk').length,
      high: deptStudents.filter(s => s.department_risk === 'High Risk').length
    };

    return {
      department,
      totalStudents: deptStudents.length,
      facilityRatings,
      yearDistribution,
      riskCounts,
      needsImprovement: deptStudents.filter(s => s.needs_improvement === 'True').length
    };
  }

  /**
   * Get risk analysis data
   */
  static getRiskAnalysis(students) {
    const highRiskStudents = students.filter(s => s.department_risk === 'High Risk');
    const moderateRiskStudents = students.filter(s => s.department_risk === 'Moderate Risk');

    // Identify facilities with most low scores
    const facilities = ['library', 'cafeteria', 'classroom', 'sports', 'hostel'];
    const lowScoreFacilities = {};

    facilities.forEach(facility => {
      const satisfactionKey = `${facility}_satisfaction_level`;
      lowScoreFacilities[facility] = students.filter(s => s[satisfactionKey] === 'Low').length;
    });

    // Department risk breakdown
    const departments = [...new Set(students.map(s => s.major))];
    const departmentRisks = departments.map(dept => {
      const deptStudents = students.filter(s => s.major === dept);
      return {
        department: dept,
        high: deptStudents.filter(s => s.department_risk === 'High Risk').length,
        moderate: deptStudents.filter(s => s.department_risk === 'Moderate Risk').length,
        low: deptStudents.filter(s => s.department_risk === 'Low Risk').length,
        total: deptStudents.length
      };
    });

    return {
      summary: {
        highRisk: highRiskStudents.length,
        moderateRisk: moderateRiskStudents.length,
        lowRisk: students.filter(s => s.department_risk === 'Low Risk').length
      },
      lowScoreFacilities,
      departmentRisks,
      criticalStudents: highRiskStudents.map(s => ({
        id: s.student_id,
        major: s.major,
        year: s.academic_year,
        lowScoreFacilityCount: s.low_score_facility_count
      }))
    };
  }

  /**
   * Get trend data for visualizations
   */
  static getTrends(students) {
    const facilities = ['library', 'cafeteria', 'classroom', 'sports', 'hostel'];
    
    // Year-wise satisfaction trends
    const years = [...new Set(students.map(s => s.academic_year))].sort();
    const yearTrends = years.map(year => {
      const yearStudents = students.filter(s => s.academic_year === year);
      const facilityAvgs = {};
      
      facilities.forEach(facility => {
        const overallKey = `overall_${facility}`;
        const sum = yearStudents.reduce((acc, s) => acc + (s[overallKey] || 0), 0);
        facilityAvgs[facility] = (sum / yearStudents.length).toFixed(2);
      });

      return {
        year,
        count: yearStudents.length,
        ...facilityAvgs
      };
    });

    return {
      yearTrends,
      facilities
    };
  }

  /**
   * Search and filter students
   */
  static filterStudents(students, filters = {}) {
    let filtered = [...students];

    if (filters.department) {
      filtered = filtered.filter(s => s.major === filters.department);
    }

    if (filters.year) {
      filtered = filtered.filter(s => s.academic_year === filters.year);
    }

    if (filters.riskLevel) {
      filtered = filtered.filter(s => s.department_risk === filters.riskLevel);
    }

    if (filters.needsImprovement !== undefined) {
      const needsImp = filters.needsImprovement ? 'True' : 'False';
      filtered = filtered.filter(s => s.needs_improvement === needsImp);
    }

    if (filters.minSatisfaction) {
      filtered = filtered.filter(s => s.overall_campus_satisfaction >= filters.minSatisfaction);
    }

    if (filters.maxSatisfaction) {
      filtered = filtered.filter(s => s.overall_campus_satisfaction <= filters.maxSatisfaction);
    }

    return filtered;
  }
}

module.exports = Analytics;
