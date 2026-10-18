import AppKit

/// Draws the black hole (event-horizon disc + spinning accretion rings) and acts as the drop target.
final class BlackHoleView: NSView {
    enum State { case idle, dormant, approach, hover }

    /// Called with the dropped file URLs. Returns how many were actually swallowed (trashed).
    var onDrop: (([URL]) -> Int)?
    /// Called when the view wants the window to grow (true) or shrink back to the notch (false).
    var onWantsExpanded: ((Bool) -> Void)?

    private(set) var state: State = .idle
    /// Centre of the notch in view coordinates (bottom-left origin). The hole wraps around it.
    var holeCenter: CGPoint = .zero { didSet { container.position = holeCenter } }
    /// Size of the notch; the event horizon is this shape and the accretion bands hug its outline.
    var notchSize: CGSize = CGSize(width: 196, height: 32) { didSet { layoutLayers() } }

    private let cornerRadius: CGFloat = 13
    private let outerBand: CGFloat = 16      // thick, slow outer accretion band
    private let innerBand: CGFloat = 6       // thin, fast, white-hot inner band
    private let bandGap: CGFloat = 3
    private let container = CALayer()
    private let glow = CAGradientLayer()
    private let outerRing = CAGradientLayer()
    private let innerRing = CAGradientLayer()
    private let disc = CALayer()
    private let caption = CATextLayer()
    private var collapseWork: DispatchWorkItem?

    override init(frame: NSRect) {
        super.init(frame: frame)
        wantsLayer = true
        layer?.masksToBounds = false
        build()
        registerForDraggedTypes([.fileURL])
    }

    required init?(coder: NSCoder) { fatalError("not used") }

    override var isFlipped: Bool { false }

    // MARK: - Layers

    private func build() {
        guard let root = layer else { return }
        root.backgroundColor = .clear
        container.opacity = 0
        container.transform = CATransform3DMakeScale(0.9, 0.9, 1)
        root.addSublayer(container)

        glow.type = .radial
        glow.colors = [
            NSColor(red: 1.0, green: 0.55, blue: 0.15, alpha: 0.75).cgColor,
            NSColor(red: 1.0, green: 0.35, blue: 0.10, alpha: 0.28).cgColor,
            NSColor(red: 0.6, green: 0.10, blue: 0.05, alpha: 0.0).cgColor,
        ]
        glow.locations = [0, 0.45, 1]
        glow.startPoint = CGPoint(x: 0.5, y: 0.5)
        glow.endPoint = CGPoint(x: 1, y: 1)
        glow.position = .zero
        container.addSublayer(glow)

        let dim = NSColor(red: 0.75, green: 0.18, blue: 0.03, alpha: 0.45).cgColor
        let ember = NSColor(red: 1.0, green: 0.5, blue: 0.12, alpha: 1.0).cgColor
        let hot = NSColor(red: 1.0, green: 0.85, blue: 0.55, alpha: 1.0).cgColor
        let white = NSColor.white.cgColor
        configureRing(outerRing, colors: [dim, ember, hot, ember, dim, dim, dim, ember, dim],
                      duration: 4.5, clockwise: true)
        configureRing(innerRing, colors: [ember, white, hot, ember, dim, ember],
                      duration: 1.7, clockwise: false)

        disc.cornerRadius = cornerRadius
        disc.maskedCorners = [.layerMinXMinYCorner, .layerMaxXMinYCorner]
        disc.backgroundColor = NSColor.black.cgColor
        disc.position = .zero
        disc.shadowColor = NSColor.black.cgColor
        disc.shadowOpacity = 0.9
        disc.shadowRadius = 8
        disc.shadowOffset = .zero
        container.addSublayer(disc)

        caption.string = ""
        caption.fontSize = 11
        caption.font = NSFont.systemFont(ofSize: 11, weight: .semibold)
        caption.foregroundColor = NSColor(red: 1, green: 0.8, blue: 0.5, alpha: 1).cgColor
        caption.alignmentMode = .center
        caption.contentsScale = 2
        caption.bounds = CGRect(x: 0, y: 0, width: 240, height: 16)
        caption.opacity = 0
        caption.shadowColor = NSColor.black.cgColor
        caption.shadowOpacity = 0.8
        caption.shadowRadius = 3
        caption.shadowOffset = .zero
        container.addSublayer(caption)
        layoutLayers()
    }

    /// Positions every layer around the notch outline. Bands are notch-shaped rounded rectangles
    /// inflated outward; a conic gradient spinning about the notch centre makes the bright arc
    /// sweep along the outline.
    private func layoutLayers() {
        let n = notchSize
        disc.bounds = CGRect(x: 0, y: 0, width: n.width + 2, height: n.height + 2)
        disc.position = .zero

        let innerOuter = n.height / 2 + bandGap + innerBand
        let outerInner = innerOuter + bandGap
        let outerOuter = outerInner + outerBand
        shapeBand(innerRing, inset: n.height / 2 + bandGap, width: innerBand)
        shapeBand(outerRing, inset: outerInner, width: outerBand)

        let glowReach = outerOuter + 40
        glow.bounds = CGRect(x: 0, y: 0, width: n.width + glowReach * 2, height: n.height + glowReach * 2)
        caption.position = CGPoint(x: 0, y: -(outerOuter + 14))
    }

    /// `inset` is how far the band's inner edge sits from the notch centre line vertically;
    /// horizontally the band keeps the same distance from the notch's edge.
    private func shapeBand(_ ring: CAGradientLayer, inset: CGFloat, width: CGFloat) {
        let n = notchSize
        let innerDist = inset - n.height / 2          // distance from notch edge to band inner edge
        let outerDist = innerDist + width
        let outerRect = CGRect(x: 0, y: 0, width: n.width + outerDist * 2, height: n.height + outerDist * 2)
        let innerRect = outerRect.insetBy(dx: width, dy: width)
        ring.bounds = outerRect
        ring.position = .zero

        let mask = (ring.mask as? CAShapeLayer) ?? CAShapeLayer()
        let path = CGMutablePath()
        path.addRoundedRect(in: outerRect, cornerWidth: cornerRadius + outerDist, cornerHeight: cornerRadius + outerDist)
        path.addRoundedRect(in: innerRect, cornerWidth: cornerRadius + innerDist, cornerHeight: cornerRadius + innerDist)
        mask.path = path
        mask.fillRule = .evenOdd
        ring.mask = mask
    }

    private func configureRing(_ ring: CAGradientLayer, colors: [CGColor], duration: Double, clockwise: Bool) {
        ring.type = .conic
        ring.colors = colors
        ring.startPoint = CGPoint(x: 0.5, y: 0.5)
        ring.endPoint = CGPoint(x: 1, y: 0.5)

        let spin = CABasicAnimation(keyPath: "transform.rotation.z")
        spin.fromValue = 0
        spin.toValue = (clockwise ? -1.0 : 1.0) * 2 * Double.pi
        spin.duration = duration
        spin.repeatCount = .infinity
        ring.add(spin, forKey: "spin")
        container.addSublayer(ring)
    }

    // MARK: - State

    func setState(_ newState: State) {
        state = newState
        CATransaction.begin()
        CATransaction.setAnimationDuration(0.35)
        CATransaction.setAnimationTimingFunction(CAMediaTimingFunction(name: .easeOut))
        switch newState {
        case .idle:
            container.opacity = 0
            container.transform = CATransform3DMakeScale(0.9, 0.9, 1)
        case .dormant:
            container.opacity = 0.55
            container.transform = CATransform3DMakeScale(0.9, 0.9, 1)
        case .approach:
            container.opacity = 0.8
            container.transform = CATransform3DMakeScale(0.96, 0.96, 1)
        case .hover:
            container.opacity = 1
            container.transform = CATransform3DMakeScale(1, 1, 1)
        }
        CATransaction.commit()
    }

    /// Grow the window and show the hole (used both by drags and by the proximity monitor).
    func wake(to newState: State) {
        collapseWork?.cancel()
        onWantsExpanded?(true)
        setState(newState)
    }

    /// Hide the hole and shrink the window back to the notch, optionally after a delay.
    func collapse(after delay: TimeInterval = 0) {
        collapseWork?.cancel()
        let work = DispatchWorkItem { [weak self] in
            guard let self else { return }
            self.setState(.idle)
            self.onWantsExpanded?(false)
        }
        collapseWork = work
        DispatchQueue.main.asyncAfter(deadline: .now() + delay, execute: work)
    }

    private func swallowed(_ count: Int) {
        let pulse = CAKeyframeAnimation(keyPath: "transform.scale")
        pulse.values = [1.0, 1.12, 0.96, 1.03, 1.0]
        pulse.keyTimes = [0, 0.25, 0.55, 0.8, 1]
        pulse.duration = 0.7
        pulse.timingFunction = CAMediaTimingFunction(name: .easeInEaseOut)
        container.add(pulse, forKey: "pulse")

        caption.string = count == 0 ? "couldn't swallow that" : (count == 1 ? "1 file devoured" : "\(count) files devoured")
        caption.opacity = 1
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.3) { [weak self] in self?.caption.opacity = 0 }
    }

    // MARK: - Drag destination

    private func hasFiles(_ info: NSDraggingInfo) -> Bool {
        info.draggingPasteboard.canReadObject(forClasses: [NSURL.self], options: [.urlReadingFileURLsOnly: true])
    }

    override func draggingEntered(_ sender: NSDraggingInfo) -> NSDragOperation {
        guard hasFiles(sender) else { return [] }
        sender.animatesToDestination = true
        wake(to: .hover)
        return .move
    }

    override func draggingUpdated(_ sender: NSDraggingInfo) -> NSDragOperation {
        hasFiles(sender) ? .move : []
    }

    override func draggingExited(_ sender: NSDraggingInfo?) {
        if state == .hover { setState(.approach) }
    }

    override func prepareForDragOperation(_ sender: NSDraggingInfo) -> Bool {
        let edge = holeCenter.y - notchSize.height / 2 + 4
        let target = CGRect(x: holeCenter.x - 3, y: edge - 3, width: 6, height: 6)
        sender.enumerateDraggingItems(options: [], for: self, classes: [NSURL.self],
                                      searchOptions: [.urlReadingFileURLsOnly: true]) { item, _, _ in
            item.draggingFrame = target
        }
        return true
    }

    override func performDragOperation(_ sender: NSDraggingInfo) -> Bool {
        let urls = sender.draggingPasteboard.readObjects(forClasses: [NSURL.self],
                                                         options: [.urlReadingFileURLsOnly: true]) as? [URL] ?? []
        guard !urls.isEmpty else { return false }
        let count = onDrop?(urls) ?? 0
        swallowed(count)
        collapse(after: 1.8)
        return count > 0
    }

    override func draggingEnded(_ sender: NSDraggingInfo) {
        if collapseWork == nil || collapseWork?.isCancelled == true { collapse() }
    }
}
