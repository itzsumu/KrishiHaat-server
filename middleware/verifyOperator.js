const verifyOperator = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized. Please login first.",
    });
  }

  if (req.user.role !== "operator") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Operator only.",
    });
  }

  if (!req.user.isVerified) {
    return res.status(403).json({
      success: false,
      message: "Your operator account is not verified yet.",
    });
  }

  next();
};

export default verifyOperator;