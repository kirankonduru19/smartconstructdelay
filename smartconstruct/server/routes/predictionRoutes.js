const express = require('express');
const router = express.Router();
const {
  createPrediction,
  getPredictions,
  getPrediction,
  deletePrediction,
  getRecommendations,
} = require('../controllers/predictionController');
const { protect, restrictRoleManager } = require('../middleware/authMiddleware');
const { predictionValidation } = require('../middleware/validationMiddleware');

router.use(protect, restrictRoleManager);

router.route('/recommendations').get(getRecommendations);
router.route('/').get(getPredictions).post(predictionValidation, createPrediction);
router.route('/:id').get(getPrediction).delete(deletePrediction);

module.exports = router;
