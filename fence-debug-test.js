// 围栏系统调试测试脚本
// 在浏览器控制台中运行此脚本来测试围栏系统

console.log('=== 围栏系统调试测试 ===');

// 1. 检查基本变量
console.log('1. 检查基本变量:');
console.log('currentUser:', currentUser);
console.log('window.fenceSystem:', window.fenceSystem);
console.log('window.gameRenderer:', window.gameRenderer);

// 2. 检查围栏系统状态
if (window.fenceSystem) {
    console.log('2. 围栏系统状态:');
    console.log('globalFenceSettings:', window.fenceSystem.globalFenceSettings);
} else {
    console.log('2. 围栏系统未初始化！');
}

// 3. 检查游戏渲染器围栏状态
if (window.gameRenderer) {
    console.log('3. 游戏渲染器围栏状态:');
    console.log('electronicFence:', window.gameRenderer.electronicFence);
} else {
    console.log('3. 游戏渲染器未初始化！');
}

// 4. 强制设置测试围栏
function forceSetTestFence() {
    console.log('4. 强制设置测试围栏...');
    
    const testBoundaries = [
        { x: -30, z: -30 },
        { x: 30, z: -30 },
        { x: 30, z: 30 },
        { x: -30, z: 30 }
    ];
    
    // 设置到围栏系统
    if (window.fenceSystem) {
        window.fenceSystem.globalFenceSettings.boundaries = testBoundaries;
        window.fenceSystem.globalFenceSettings.enabled = true;
        console.log('围栏系统设置完成');
    }
    
    // 设置到游戏渲染器
    if (window.gameRenderer) {
        window.gameRenderer.electronicFence.boundaries = testBoundaries;
        window.gameRenderer.electronicFence.enabled = true;
        console.log('游戏渲染器设置完成');
        console.log('游戏渲染器围栏状态:', window.gameRenderer.electronicFence);
    }
    
    console.log('测试围栏设置完成！');
}

// 5. 测试围栏检测
function testFenceDetection() {
    console.log('5. 测试围栏检测...');
    
    if (!window.gameRenderer) {
        console.log('游戏渲染器未初始化，无法测试');
        return;
    }
    
    // 测试几个位置
    const testPositions = [
        { x: 0, z: 0, desc: '中心点' },
        { x: 25, z: 25, desc: '围栏内' },
        { x: 50, z: 50, desc: '围栏外' },
        { x: -50, z: -50, desc: '围栏外' }
    ];
    
    testPositions.forEach(pos => {
        const isInside = window.gameRenderer.isPointInsideFence(pos.x, pos.z);
        console.log(`位置${pos.desc}(${pos.x},${pos.z}): ${isInside ? '在围栏内' : '在围栏外'}`);
    });
}

// 6. 测试移动限制
function testMovementConstraint() {
    console.log('6. 测试移动限制...');
    
    if (!window.gameRenderer) {
        console.log('游戏渲染器未初始化，无法测试');
        return;
    }
    
    // 测试移动到不同位置
    const testMoves = [
        { x: 0, z: 0, desc: '中心点' },
        { x: 25, z: 25, desc: '围栏内' },
        { x: 50, z: 50, desc: '围栏外' }
    ];
    
    testMoves.forEach(move => {
        const result = window.gameRenderer.constrainPlayerMovement(move.x, move.z);
        console.log(`尝试移动到${move.desc}(${move.x},${move.z}), 实际位置: (${result.x},${result.z})`);
    });
}

// 运行测试
console.log('开始运行测试...');
forceSetTestFence();
testFenceDetection();
testMovementConstraint();

console.log('=== 测试完成 ===');
console.log('如果看到错误或异常，请将控制台输出发送给开发者');

// 导出测试函数供手动调用
window.debugFenceTest = {
    forceSetTestFence,
    testFenceDetection,
    testMovementConstraint
};