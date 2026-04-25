const LandSale = require("../models/LandSale");
const LandRecord = require("../models/LandRecord");
const Notification = require("../models/Notification");
const { paginate } = require("../utils/paginateQuery");

// GET /api/land-sale — browse listings
const getListings = async (req, res) => {
  try {
    const { state, district, minPrice, maxPrice, page = 1, limit = 20 } = req.query;
    const query = { status: "listed", isActive: true };
    if (minPrice || maxPrice) {
      query.askingPrice = {};
      if (minPrice) query.askingPrice.$gte = parseFloat(minPrice);
      if (maxPrice) query.askingPrice.$lte = parseFloat(maxPrice);
    }
    // Filter by land address
    if (state || district) {
      const landQ = {};
      if (state) landQ["address.state"] = new RegExp(state, "i");
      if (district) landQ["address.district"] = new RegExp(district, "i");
      const lands = await LandRecord.find(landQ).select("_id");
      query.land = { $in: lands.map((l) => l._id) };
    }

    const result = await paginate(LandSale, query, {
      page, limit,
      sort: { createdAt: -1 },
      populate: [
        { path: "land", select: "surveyNumber area soilType address location" },
        { path: "seller", select: "name phone district state" },
      ],
    });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// POST /api/land-sale — list a land for sale
const createListing = async (req, res) => {
  try {
    const { landId, askingPrice, priceUnit, description, images } = req.body;
    if (!landId || !askingPrice)
      return res.status(400).json({ success: false, message: "Land ID and asking price required" });

    const land = await LandRecord.findOne({ _id: landId, owner: req.user._id });
    if (!land) return res.status(404).json({ success: false, message: "Land record not found or not yours" });

    const existing = await LandSale.findOne({ land: landId, status: { $in: ["listed", "under_negotiation"] } });
    if (existing) return res.status(409).json({ success: false, message: "This land is already listed for sale" });

    const listing = await LandSale.create({
      land: landId, seller: req.user._id,
      askingPrice, priceUnit, description, images,
    });
    // Mark land as for sale
    await LandRecord.findByIdAndUpdate(landId, { isForSale: true });

    return res.status(201).json({ success: true, message: "Land listed for sale", listing });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// GET /api/land-sale/:id
const getListingById = async (req, res) => {
  try {
    const listing = await LandSale.findById(req.params.id)
      .populate("land seller buyer");
    if (!listing) return res.status(404).json({ success: false, message: "Listing not found" });
    await LandSale.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });
    return res.status(200).json({ success: true, listing });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// POST /api/land-sale/:id/negotiate — buyer sends offer
const negotiate = async (req, res) => {
  try {
    const { message, offeredPrice } = req.body;
    const listing = await LandSale.findOne({ _id: req.params.id, status: "listed" });
    if (!listing) return res.status(404).json({ success: false, message: "Listing not found" });
    if (listing.seller.toString() === req.user._id.toString())
      return res.status(400).json({ success: false, message: "Cannot negotiate on your own listing" });

    listing.negotiationMessages.push({ sender: req.user._id, message, offeredPrice });
    listing.status = "under_negotiation";
    listing.buyer = req.user._id;
    await listing.save();

    await Notification.create({
      recipient: listing.seller,
      type: "land_sale_inquiry",
      title: "New offer on your land",
      message: `${req.user.name} offered ₹${offeredPrice?.toLocaleString("en-IN") || ""} for your land listing`,
      data: { listingId: listing._id },
    });

    return res.status(200).json({ success: true, message: "Offer sent to seller" });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// PATCH /api/land-sale/:id/close — seller marks as sold
const closeListing = async (req, res) => {
  try {
    const { finalPrice } = req.body;
    const listing = await LandSale.findOne({ _id: req.params.id, seller: req.user._id });
    if (!listing) return res.status(404).json({ success: false, message: "Listing not found or unauthorized" });
    listing.status = "sold";
    listing.finalPrice = finalPrice || listing.askingPrice;
    listing.soldAt = new Date();
    await listing.save();
    await LandRecord.findByIdAndUpdate(listing.land, { isForSale: false });
    return res.status(200).json({ success: true, message: "Listing closed as sold", listing });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// DELETE /api/land-sale/:id — withdraw listing
const withdrawListing = async (req, res) => {
  try {
    const listing = await LandSale.findOneAndUpdate(
      { _id: req.params.id, seller: req.user._id },
      { status: "withdrawn", isActive: false },
      { new: true }
    );
    if (!listing) return res.status(404).json({ success: false, message: "Listing not found" });
    await LandRecord.findByIdAndUpdate(listing.land, { isForSale: false });
    return res.status(200).json({ success: true, message: "Listing withdrawn" });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = { getListings, createListing, getListingById, negotiate, closeListing, withdrawListing };
