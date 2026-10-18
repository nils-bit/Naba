import AppKit

/// A transparent, always-on-top panel parked exactly over the notch. Idle it is just the
/// notch rectangle (nothing to click there anyway); while something is dragged near it, it
/// grows downward so the black hole can be seen and dropped on.
final class NotchWindow: NSPanel {
    let holeView = BlackHoleView()
    /// Click-through companion that shows a dim ring around the notch whenever nothing is being dragged.
    private let glowWindow = GlowWindow()
    private(set) var notchRect: NSRect = .zero
    private(set) var isExpanded = false

    private let sideMargin: CGFloat = 70
    private let belowNotch: CGFloat = 104

    init() {
        super.init(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                   backing: .buffered, defer: false)
        isOpaque = false
        backgroundColor = .clear
        hasShadow = false
        level = .screenSaver
        collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle, .fullScreenAuxiliary]
        isMovable = false
        hidesOnDeactivate = false
        isFloatingPanel = true
        animationBehavior = .none
        contentView = holeView
        holeView.onWantsExpanded = { [weak self] expanded in self?.setExpanded(expanded) }
        reposition()
        glowWindow.orderFrontRegardless()
    }

    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }

    /// Screen point at the middle of the notch's bottom edge, where the hole is centred.
    var holeCenterOnScreen: CGPoint { CGPoint(x: notchRect.midX, y: notchRect.minY) }

    func reposition() {
        let screen = NSScreen.screens.first { $0.safeAreaInsets.top > 0 }
            ?? NSScreen.main ?? NSScreen.screens[0]
        notchRect = Self.notchRect(on: screen)
        applyFrame()
    }

    func setExpanded(_ expanded: Bool) {
        guard expanded != isExpanded else { return }
        isExpanded = expanded
        applyFrame()
        glowWindow.setVisible(!expanded)
    }

    /// Frame used while a drag is near: wide enough for the bands and glow around the notch.
    private var expandedFrame: NSRect {
        NSRect(x: notchRect.midX - notchRect.width / 2 - sideMargin,
               y: notchRect.minY - belowNotch,
               width: notchRect.width + sideMargin * 2,
               height: notchRect.height + belowNotch)
    }

    private func applyFrame() {
        let frame = isExpanded ? expandedFrame : notchRect
        setFrame(frame, display: true)
        holeView.notchSize = notchRect.size
        holeView.holeCenter = CGPoint(x: frame.width / 2, y: frame.height - notchRect.height / 2)
        glowWindow.layout(frame: expandedFrame, notchRect: notchRect)
    }

    static func notchRect(on screen: NSScreen) -> NSRect {
        let full = screen.frame
        if screen.safeAreaInsets.top > 0,
           let left = screen.auxiliaryTopLeftArea, let right = screen.auxiliaryTopRightArea {
            let height = screen.safeAreaInsets.top
            return NSRect(x: left.maxX, y: full.maxY - height, width: right.minX - left.maxX, height: height)
        }
        // No notch on this display: pretend there is one in the middle of the menu bar.
        let menuBar = max(full.maxY - screen.visibleFrame.maxY, 24)
        let width: CGFloat = 196
        return NSRect(x: full.midX - width / 2, y: full.maxY - menuBar, width: width, height: menuBar)
    }
}

/// Always-on, click-through panel that draws the dormant black hole around the notch.
/// Hidden while the drop window is expanded so the two never show at once.
final class GlowWindow: NSPanel {
    private let view = BlackHoleView()

    init() {
        super.init(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                   backing: .buffered, defer: false)
        isOpaque = false
        backgroundColor = .clear
        hasShadow = false
        ignoresMouseEvents = true
        level = .statusBar
        collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]
        isMovable = false
        hidesOnDeactivate = false
        animationBehavior = .none
        contentView = view
        view.unregisterDraggedTypes()
        view.setState(.dormant)
    }

    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }

    func layout(frame: NSRect, notchRect: NSRect) {
        setFrame(frame, display: true)
        view.notchSize = notchRect.size
        view.holeCenter = CGPoint(x: frame.width / 2, y: frame.height - notchRect.height / 2)
    }

    func setVisible(_ visible: Bool) {
        if visible { orderFrontRegardless() } else { orderOut(nil) }
    }
}
