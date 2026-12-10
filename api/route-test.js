export default function handler(req, res) {
  res.status(200).json({
    success: true,
    message: "MATCHDAY diagnostic function is working",
    url: req.url,
    method: req.method
  });
}
