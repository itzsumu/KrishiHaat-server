import mongoose from "mongoose";

const getUserCollection = () => {
  const db = mongoose.connection.db;

  if (!db) {
    throw new Error("Database connection is not ready.");
  }

  return db.collection("user");
};

// GET: Logged-in user can view their own profile
export const getMyProfile = async (req, res) => {
  try {
    if (!req.user || !req.user.email) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const collection = getUserCollection();

    const user = await collection.findOne(
      { email: req.user.email },
      {
        projection: {
          name: 1,
          email: 1,
          role: 1,
          phone: 1,
          district: 1,
          farmName: 1,
          isVerified: 1,
          image: 1,
          createdAt: 1,
          updatedAt: 1,
        },
      }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user: {
        ...user,
        id: String(user._id),
      },
    });
  } catch (error) {
    console.error("Get My Profile Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve profile.",
    });
  }
};

// GET: Admin can view all registered users
export const getAllUsers = async (req, res) => {
  try {
    const collection = getUserCollection();

    const users = await collection
      .find(
        {},
        {
          projection: {
            name: 1,
            email: 1,
            role: 1,
            phone: 1,
            district: 1,
            farmName: 1,
            isVerified: 1,
            image: 1,
            createdAt: 1,
            updatedAt: 1,
          },
        }
      )
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      total: users.length,
      users,
    });
  } catch (error) {
    console.error("Get Users Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve users.",
    });
  }
};

// PATCH: Admin can verify or unverify an operator
export const updateOperatorVerification = async (req, res) => {
  try {
    const { id } = req.params;
    const { isVerified } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Valid user ID is required.",
      });
    }

    if (typeof isVerified !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isVerified must be true or false.",
      });
    }

    const collection = getUserCollection();

    const conditions = [{ _id: id }, { id }];

    if (mongoose.Types.ObjectId.isValid(id)) {
      conditions.push({
        _id: new mongoose.Types.ObjectId(id),
      });
    }

    const user = await collection.findOne({
      $or: conditions,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.role !== "operator") {
      return res.status(400).json({
        success: false,
        message: "Only operator accounts can be verified.",
      });
    }

    await collection.updateOne(
      { _id: user._id },
      {
        $set: {
          isVerified,
          updatedAt: new Date(),
        },
      }
    );

    return res.status(200).json({
      success: true,
      message: isVerified
        ? "Operator verified successfully."
        : "Operator verification removed successfully.",
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified,
      },
    });
  } catch (error) {
    console.error("Operator Verification Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update operator verification.",
    });
  }
};