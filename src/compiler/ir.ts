import { Expr, IRInstruction, Stmt } from './types';

export function generateIR(statements: Stmt[]): IRInstruction[] {
  const instructions: IRInstruction[] = [];
  let addr = 0;

  const emit = (op: string, arg?: string, comment?: string): number => {
    const currentAddr = addr++;
    instructions.push({ address: currentAddr, op, arg, comment });
    return currentAddr;
  };

  const compileExpr = (expr: Expr) => {
    switch (expr.type) {
      case 'Literal':
        emit('LOAD_CONST', JSON.stringify(expr.value));
        break;
      case 'Identifier':
        emit('LOAD_VAR', expr.name);
        break;
      case 'ArrayLiteral':
        for (const el of expr.elements) {
          compileExpr(el);
        }
        emit('BUILD_LIST', String(expr.elements.length));
        break;
      case 'AssignExpr':
        compileExpr(expr.value);
        emit('STORE_VAR', expr.name);
        break;
      case 'IndexExpr':
        compileExpr(expr.object);
        compileExpr(expr.index);
        emit('LOAD_INDEX');
        break;
      case 'IndexAssignExpr':
        compileExpr(expr.object);
        compileExpr(expr.index);
        compileExpr(expr.value);
        emit('STORE_INDEX');
        break;
      case 'UnaryExpr':
        compileExpr(expr.right);
        emit('UNARY_OP', expr.operator);
        break;
      case 'BinaryExpr':
        compileExpr(expr.left);
        compileExpr(expr.right);
        emit('BINARY_OP', expr.operator);
        break;
      case 'LogicalExpr':
        compileExpr(expr.left);
        compileExpr(expr.right);
        emit('LOGIC_OP', expr.operator);
        break;
      case 'CallExpr':
        for (const arg of expr.args) {
          compileExpr(arg);
        }
        emit(
          expr.isInput ? 'SYSCALL_INPUT' : expr.canonicalBuiltin ? 'CALL_BUILTIN' : 'CALL_FN',
          `${expr.callee}/${expr.args.length}`
        );
        break;
    }
  };

  const compileStmt = (stmt: Stmt) => {
    switch (stmt.type) {
      case 'PrintStmt':
        for (const e of stmt.exprs) {
          compileExpr(e);
        }
        emit('PRINT', String(stmt.exprs.length));
        break;
      case 'ExprStmt':
        compileExpr(stmt.expr);
        emit('POP');
        break;
      case 'BlockStmt':
        for (const s of stmt.body) compileStmt(s);
        break;
      case 'IfStmt': {
        compileExpr(stmt.test);
        const jmpFalseIdx = emit('JUMP_IF_FALSE', '??');
        compileStmt(stmt.consequent);
        if (stmt.alternate) {
          const jmpEndIdx = emit('JUMP', '??');
          instructions[jmpFalseIdx].arg = String(addr);
          compileStmt(stmt.alternate);
          instructions[jmpEndIdx].arg = String(addr);
        } else {
          instructions[jmpFalseIdx].arg = String(addr);
        }
        break;
      }
      case 'WhileStmt': {
        const startAddr = addr;
        compileExpr(stmt.test);
        const jmpFalseIdx = emit('JUMP_IF_FALSE', '??');
        compileStmt(stmt.body);
        emit('JUMP', String(startAddr));
        instructions[jmpFalseIdx].arg = String(addr);
        break;
      }
      case 'ForInStmt': {
        compileExpr(stmt.iterable);
        emit('GET_ITER');
        const loopStart = addr;
        const jmpDoneIdx = emit('FOR_ITER', `${stmt.varName} -> ??`);
        compileStmt(stmt.body);
        emit('JUMP', String(loopStart));
        instructions[jmpDoneIdx].arg = `${stmt.varName} -> ${addr}`;
        break;
      }
      case 'FuncDecl':
        emit('FUNC_DEF', `${stmt.name}(${stmt.params.join(', ')})`);
        compileStmt(stmt.body);
        emit('FUNC_END', stmt.name);
        break;
      case 'ReturnStmt':
        if (stmt.value) compileExpr(stmt.value);
        else emit('LOAD_CONST', 'null');
        emit('RETURN');
        break;
      case 'BreakStmt':
        emit('BREAK');
        break;
      case 'ContinueStmt':
        emit('CONTINUE');
        break;
      case 'PassStmt':
        emit('NOP');
        break;
    }
  };

  for (const stmt of statements) {
    compileStmt(stmt);
  }
  emit('HALT');

  return instructions;
}
