export default function handler(req, res) {
  res.status(200).json({
    success: true,
    message: "MATCHDAY API function is running",
    method: req.method
  });
}