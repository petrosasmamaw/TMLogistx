/** External taxi / Uber flows are disabled — fleet assignment only. */
export function externalTransportDisabled(_req, res) {
  res.status(410).json({
    success: false,
    error: 'External transport is not available. Assign a fleet vehicle and driver instead.',
  });
}